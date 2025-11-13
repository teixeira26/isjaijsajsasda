import { getName } from '#components/Assignee/utils';

export const getMentions = (assignees, editedComment) => {
  const namesWithAt = assignees?.map(
    ({ name: assigneName, surname }) => `@${getName(null, assigneName, surname)}`
  );
  return namesWithAt?.reduce(
    (acc, assigneName) => acc.replace(assigneName, `<span>${assigneName}</span>`),
    editedComment
  );
};
