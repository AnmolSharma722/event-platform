process.env.NODE_ENV = 'test';

import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const { app } = await import('../src/app.js');
const { connectDatabase } = await import('../src/config/db.js');

let mongo;
const orgA = request.agent(app);
const orgB = request.agent(app);
const visitor = request(app);

before(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDatabase(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

const signUp = (agent, email) =>
  agent.post('/api/auth/register').send({ name: 'Test Org', email, phone: '9876543210', password: 'Passw0rd!' });

const nextYear = new Date().getFullYear() + 1;
const details = {
  name: `TechFest ${nextYear}`,
  description: 'Annual technical festival',
  category: 'Technology',
  date: `${nextYear}-03-15`,
  startTime: '10:00',
  endTime: '17:00',
  mode: 'offline',
  venue: 'Main Auditorium',
  organizerName: 'Tech Club',
  contactEmail: 'club@example.com',
};

let event;
let field;

const register = (email, categoryId, extra = {}) =>
  visitor.post(`/api/public/events/${event.slug}/register`).send({
    ticketCategoryId: categoryId,
    answers: { [field.name]: 'Asha Rao', [field.email]: email, [field.phone]: '9876543210', ...extra },
  });

describe('authentication and access control', () => {
  test('signs up, hides the password hash and sets an httpOnly cookie', async () => {
    const res = await signUp(orgA, 'a@example.com');
    assert.equal(res.status, 201);
    assert.equal(res.body.organization.passwordHash, undefined);
    assert.match(res.headers['set-cookie'][0], /HttpOnly/);
    assert.equal((await signUp(orgB, 'b@example.com')).status, 201);
  });

  test('rejects duplicate email, weak password and wrong password', async () => {
    assert.equal((await signUp(request(app), 'a@example.com')).status, 409);
    const weak = await request(app).post('/api/auth/register')
      .send({ name: 'X', email: 'x@example.com', phone: '9876543210', password: 'short' });
    assert.equal(weak.status, 400);
    assert.ok(weak.body.fields.password);
    const wrong = await request(app).post('/api/auth/login').send({ email: 'a@example.com', password: 'nope12345' });
    assert.equal(wrong.status, 401);
  });

  test('requires login for organizer routes', async () => {
    assert.equal((await visitor.get('/api/events')).status, 401);
  });

  test("another organization cannot read or change someone's event", async () => {
    const created = await orgA.post('/api/events').send(details);
    assert.equal(created.status, 201);
    event = created.body.event;
    assert.equal(event.slug, `techfest-${nextYear}`);

    const base = `/api/events/${event._id}`;
    for (const res of [
      await orgB.get(base),
      await orgB.delete(base),
      await orgB.put(`${base}/details`).send(details),
      await orgB.post(`${base}/status`).send({ action: 'publish' }),
      await orgB.get(`${base}/registrations`),
      await orgB.get(`${base}/registrations/export`),
      await orgB.get(`${base}/stats`),
    ]) {
      assert.equal(res.status, 404);
    }
    assert.equal((await orgB.get('/api/events')).body.events.length, 0);
  });

  test('gives a second event with the same name a different slug', async () => {
    const res = await orgA.post('/api/events').send(details);
    assert.equal(res.body.event.slug, `techfest-${nextYear}-2`);
    assert.equal((await orgA.delete(`/api/events/${res.body.event._id}`)).status, 204);
  });
});

describe('publishing and registration', () => {
  test('a draft event is not public', async () => {
    assert.equal((await visitor.get(`/api/public/events/${event.slug}`)).status, 404);
  });

  test('saves tickets and a custom form, then publishes', async () => {
    const base = `/api/events/${event._id}`;
    const tickets = await orgA.put(`${base}/tickets`).send({
      ticketCategories: [{ name: 'General', quantity: 2 }, { name: 'VIP', quantity: 5 }],
      maxRegistrations: 3,
      registrationStartsAt: new Date(Date.now() - 60_000),
      registrationEndsAt: new Date(`${nextYear}-03-14T00:00:00Z`),
    });
    assert.equal(tickets.status, 200);
    event = tickets.body.event;

    const [name, email, phone] = event.formFields;
    field = { name: name.id, email: email.id, phone: phone.id };
    const form = await orgA.put(`${base}/form`).send({
      formFields: [
        ...event.formFields,
        { id: 'age', label: 'Age', type: 'number', required: true, min: 16, max: 60, options: [] },
        { id: 'tshirt', label: 'T-shirt', type: 'dropdown', required: false, options: ['S', 'M'] },
      ],
    });
    assert.equal(form.status, 200);
    assert.equal((await orgA.post(`${base}/status`).send({ action: 'publish' })).status, 200);

    const page = await visitor.get(`/api/public/events/${event.slug}`);
    assert.equal(page.status, 200);
    assert.equal(page.body.event.seats.remaining, 3);
    assert.equal(page.body.event.onlineLink, undefined);
  });

  test('the form cannot drop the email field', async () => {
    const res = await orgA.put(`/api/events/${event._id}/form`).send({
      formFields: event.formFields.filter((f) => f.system !== 'email').concat(
        { id: 'z', label: 'Z', type: 'text', required: false, options: [] }),
    });
    assert.equal(res.status, 400);
  });

  test('validates answers on the server', async () => {
    const res = await register('not-an-email', event.ticketCategories[0]._id, { age: 12, tshirt: 'XXL', [field.phone]: '12' });
    assert.equal(res.status, 400);
    assert.deepEqual(Object.keys(res.body.fields).sort(), [field.email, field.phone, 'age', 'tshirt'].sort());
  });

  test('registers, returns an ID, and blocks the same email twice', async () => {
    const general = event.ticketCategories[0]._id;
    const res = await register('p1@example.com', general, { age: 20 });
    assert.equal(res.status, 201);
    assert.match(res.body.registrationId, /^REG-[A-Z0-9]{10}$/);
    assert.equal((await register('P1@example.com', general, { age: 20 })).status, 409);

    const confirmation = await visitor.get(`/api/public/registrations/${res.body.registrationId}`);
    assert.equal(confirmation.body.registration.name, 'Asha Rao');
    const ticket = await visitor.get(`/api/public/registrations/${res.body.registrationId}/ticket`);
    assert.equal(ticket.headers['content-type'], 'application/pdf');
  });

  test('never oversells when many people register at the same moment', async () => {
    const [general, vip] = event.ticketCategories.map((t) => t._id);
    // General has 1 seat left; the event has 2 seats left in total.
    const generalResults = await Promise.all([1, 2, 3, 4, 5].map((n) => register(`g${n}@example.com`, general, { age: 20 })));
    assert.equal(generalResults.filter((r) => r.status === 201).length, 1);
    const vipResults = await Promise.all([1, 2, 3, 4, 5].map((n) => register(`v${n}@example.com`, vip, { age: 20 })));
    assert.equal(vipResults.filter((r) => r.status === 201).length, 1);

    const stats = await orgA.get(`/api/events/${event._id}/stats`);
    assert.equal(stats.body.total, 3);
    assert.equal(stats.body.remaining, 0);
    const page = await visitor.get(`/api/public/events/${event.slug}`);
    assert.equal(page.body.event.registrationState.reason, 'sold_out');
  });

  test('will not lower quantities below what is already taken', async () => {
    const res = await orgA.put(`/api/events/${event._id}/tickets`).send({
      ticketCategories: [{ _id: event.ticketCategories[1]._id, name: 'VIP', quantity: 5 }],
      maxRegistrations: 10,
      registrationStartsAt: event.registrationStartsAt,
      registrationEndsAt: event.registrationEndsAt,
    });
    assert.equal(res.status, 400);
  });

  test('searches, filters and exports participants', async () => {
    const base = `/api/events/${event._id}/registrations`;
    assert.equal((await orgA.get(`${base}?q=p1%40`)).body.total, 1);
    assert.equal((await orgA.get(`${base}?q=.*`)).body.total, 0); // regex characters are escaped
    assert.equal((await orgA.get(`${base}?category=${event.ticketCategories[0]._id}`)).body.total, 2);
    assert.equal((await orgA.get(`${base}?from=2000-01-01&to=2000-01-02`)).body.total, 0);

    const csv = await orgA.get(`${base}/export`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers['content-type'], /text\/csv/);
    assert.equal(csv.text.trim().split('\r\n').length, 4);
  });

  test('stops registration when closed or past the end date', async () => {
    const base = `/api/events/${event._id}`;
    const vip = event.ticketCategories[1]._id;
    await orgA.post(`${base}/status`).send({ action: 'close' });
    const closed = await register('late@example.com', vip, { age: 20 });
    assert.equal(closed.status, 409);
    assert.match(closed.body.message, /closed/i);

    await orgA.post(`${base}/status`).send({ action: 'reopen' });
    await mongoose.model('Event').updateOne({ _id: event._id }, { registrationEndsAt: new Date(Date.now() - 1000) });
    const ended = await register('late@example.com', vip, { age: 20 });
    assert.match(ended.body.message, /ended/i);

    // Even with an open window, a finished event takes no registrations.
    await mongoose.model('Event').updateOne(
      { _id: event._id },
      { registrationEndsAt: new Date(Date.now() + 60_000), endsAt: new Date(Date.now() - 1000) });
    const over = await register('late@example.com', vip, { age: 20 });
    assert.match(over.body.message, /taken place/i);
  });

  test('rejects files that are not really images', async () => {
    const res = await orgA.post('/api/uploads').attach('file', Buffer.from('<script>alert(1)</script>'), 'x.png');
    assert.equal(res.status, 400);
  });
});

describe('admin', () => {
  test('is separate from organization login and can moderate', async () => {
    assert.equal((await orgA.get('/api/admin/overview')).status, 401);

    const bcrypt = (await import('bcryptjs')).default;
    await mongoose.model('Admin').create({ email: 'admin@example.com', passwordHash: await bcrypt.hash('Admin@12345', 4) });
    const admin = request.agent(app);
    await admin.post('/api/admin/login').send({ email: 'admin@example.com', password: 'Admin@12345' }).expect(200);
    assert.equal((await admin.get('/api/admin/overview')).body.registrations, 3);

    await admin.patch(`/api/admin/events/${event._id}`).send({ takenDown: true, reason: 'Spam' }).expect(200);
    assert.equal((await visitor.get(`/api/public/events/${event.slug}`)).status, 404);

    const orgs = await admin.get('/api/admin/organizations');
    const target = orgs.body.organizations.find((o) => o.email === 'a@example.com');
    assert.equal(target.passwordHash, undefined);
    await admin.patch(`/api/admin/organizations/${target._id}`).send({ isActive: false }).expect(200);
    assert.equal((await orgA.get('/api/events')).status, 403);
  });
});
