import { schema as Schema } from '../../db.js';

const actionCommentSchema = new Schema(
  {
    content: String,
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    date: Date,
    workspace: { type: Schema.Types.ObjectId, ref: 'Workspace' }
  },
  {}
);

export default actionCommentSchema;
