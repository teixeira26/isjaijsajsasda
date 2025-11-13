export const mapCommentValues =
  currentUser =>
  ({ content, rawDate, user, id, mentions }) => ({
    content,
    date: rawDate,
    user: user?.id,
    workspace: currentUser?.workspace,
    id,
    mentions
  });
