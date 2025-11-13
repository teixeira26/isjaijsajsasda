import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/ChatbotOptions.css';

const PendingCasesNext2 = ({ actionProvider }) => {
  const options = [
    {
      text: '¿Podrías proveerme un listado de esas causas?',
      handleClick: () => actionProvider.handlePendingCasesList(),
      id: 1
    }
  ];

  return (
    <div className="pending-cases-next">
      {options.map(option => (
        <button key={option.id} type="button" onClick={option.handleClick} className="welcome-option-button">
          {option.text}
        </button>
      ))}
    </div>
  );
};

PendingCasesNext2.propTypes = {
  actionProvider: PropTypes.shape({
    handlePendingCasesList: PropTypes.func.isRequired
  }).isRequired
};

export default PendingCasesNext2;
