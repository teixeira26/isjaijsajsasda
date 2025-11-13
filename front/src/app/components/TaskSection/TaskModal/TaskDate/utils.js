export const getNames = name => ({
  date: `${name}.date`,
  time: `${name}.time`
});

export const getComponents = ({ date, time, openDate, openTime, isDateOpen, isTimeOpen }) => [
  {
    label: date,
    onClick: openDate,
    isOpen: isDateOpen,
    errorClassName: 'text-danger-300'
  },
  {
    label: 'divider'
  },
  {
    label: time,
    onClick: openTime,
    isOpen: isTimeOpen
  }
];
