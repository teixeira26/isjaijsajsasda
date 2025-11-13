export const mapAssigneesProps = assignees =>
  assignees?.map(assignee => ({
    className: 'relative z-20 w-6 h-6 flex flex-col items-center justify-center',
    contentClassName: 'absolute w-6 h-6 -ml-0',
    containerClassName: 'relative z-20 !w-6 !h-6 !m-0',
    pictureClassName: 'absolute rounded-full !w-6 !h-6 -ml-0',
    ...assignee
  }));
