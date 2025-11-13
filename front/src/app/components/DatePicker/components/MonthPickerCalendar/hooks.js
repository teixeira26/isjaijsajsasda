import { useState } from 'react';

import { getCurrentYear } from '#utils/date';

export const useMonthPicker = ({ onChange, selected = '' }) => {
  const [selectedMonth, setSelectedMonth] = useState(selected);
  const [currentYear, setCurrentYear] = useState(getCurrentYear);
  const minYear = getCurrentYear();

  const handleChange = month => {
    setSelectedMonth(month);
    onChange(month);
  };

  const clearSelection = () => handleChange('');

  const handlePrevYear = () => {
    if (currentYear > minYear) {
      setCurrentYear(prev => prev - 1);
    }
  };

  const handleNextYear = () => {
    setCurrentYear(prev => prev + 1);
  };

  const handleKeyPress = (e, keys, action) => {
    if (keys.includes(e.key)) {
      e.preventDefault();
      action();
    }
  };

  return {
    selectedMonth,
    currentYear,
    minYear,
    handleChange,
    clearSelection,
    handlePrevYear,
    handleNextYear,
    handleKeyPress
  };
};
