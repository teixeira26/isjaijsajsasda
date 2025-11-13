import { TYPE_COLOR } from '#components/TaskSection/TaskRow/constants';

export const taskClassName = ({ type }) => {
  const { stroke, color } = TYPE_COLOR[type];
  return {
    className: `rounded !border-l-4 border-y-0 border-r-0 border-solid ${stroke} ${color}`
  };
};
