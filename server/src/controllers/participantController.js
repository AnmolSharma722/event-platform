import mongoose from 'mongoose';
import { Registration } from '../models/Registration.js';
import { env } from '../config/env.js';
import { toCsv } from '../utils/csv.js';
import { escapeRegex, formatAnswer } from '../utils/format.js';
import { HttpError } from '../utils/httpError.js';

// Shared by the list and the CSV export, so both show the same people.
function buildFilter(eventId, query) {
  const filter = { event: eventId };
  const asText = (value) => (typeof value === 'string' ? value.trim() : '');

  const search = asText(query.q).slice(0, 100);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }, { phone: pattern }];
  }

  const category = asText(query.category);
  if (mongoose.isValidObjectId(category)) filter.ticketCategoryId = category;

  const day = (value, time) => {
    const date = new Date(`${value}T${time}${env.tzOffset}`);
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const from = day(asText(query.from), '00:00:00.000');
  const to = day(asText(query.to), '23:59:59.999');
  if (from || to) {
    filter.createdAt = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  }
  return filter;
}

export async function listParticipants(req, res) {
  const filter = buildFilter(req.event._id, req.query);
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = 20;

  const [participants, total] = await Promise.all([
    Registration.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Registration.countDocuments(filter),
  ]);

  res.json({ participants, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}

export async function getParticipant(req, res) {
  const participant = await Registration.findOne({
    registrationId: req.params.registrationId,
    event: req.event._id, // must belong to the event that was already ownership-checked
  });
  if (!participant) throw new HttpError(404, 'Participant not found');
  res.json({ participant });
}

export async function exportParticipants(req, res) {
  const participants = await Registration.find(buildFilter(req.event._id, req.query)).sort({ createdAt: 1 }).lean();

  // Columns: current form fields, then any removed field that still has data.
  const columns = new Map(req.event.formFields.map((f) => [f.id, f.label]));
  for (const person of participants) {
    for (const answer of person.answers) {
      if (!columns.has(answer.fieldId)) columns.set(answer.fieldId, answer.label);
    }
  }

  const header = ['Registration ID', 'Ticket Category', 'Registered At', ...columns.values()];
  const rows = participants.map((person) => {
    const byField = new Map(person.answers.map((a) => [a.fieldId, a.value]));
    return [
      person.registrationId,
      person.ticketCategoryName,
      person.createdAt.toISOString(),
      ...[...columns.keys()].map((id) => {
        const value = formatAnswer(byField.get(id));
        return String(value).startsWith('/uploads/') ? `${env.appUrl}${value}` : value;
      }),
    ];
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${req.event.slug}-participants.csv"`);
  res.send('﻿' + toCsv([header, ...rows])); // BOM so Excel reads UTF-8 correctly
}
