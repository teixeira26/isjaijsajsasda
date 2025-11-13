import { schema as Schema } from '../db.js';

const taskFileSchema = new Schema(
  {
    url: String,
    uploadDate: Date,
    type: String,
    name: String,
    fileId: String
  },
  { _id: false, id: false }
);

export default taskFileSchema;
