import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  // Make sure unique indexes exist before the app accepts requests.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
