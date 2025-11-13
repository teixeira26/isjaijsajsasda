import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/ChatbotOptions.css';

const PendingCasesNext1 = ({ actionProvider }) => {
  const options = [
    {
      text: '¿Y cuántas de ellas han tenido movimientos en los últimos 6 meses?',
      handleClick: () => actionProvider.handlePendingCasesMovements(),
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

PendingCasesNext1.propTypes = {
  actionProvider: PropTypes.shape({
    handlePendingCasesMovements: PropTypes.func.isRequired
  }).isRequired
};

export default PendingCasesNext1;
