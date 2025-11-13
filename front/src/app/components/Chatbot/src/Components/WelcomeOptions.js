import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/ChatbotOptions.css';

const WelcomeOptions = ({ actionProvider }) => {
  const ask = text => {
    actionProvider.echoUser?.(text);
    actionProvider.sendToApi?.(text);
  };

  // Handlers con prefijo "handle" (regla react/jsx-handler-names)
  const handleHelp = () => ask('¿En qué podrías ayudar?');
  const handleUpdates = () => ask('Últimas actualizaciones');
  const handleCountByState = () => ask('Cantidad de expedientes por estado');

  const options = [
    { id: 1, text: '¿En qué podrías ayudar?', handler: handleHelp },
    { id: 2, text: 'Últimas actualizaciones', handler: handleUpdates },
    { id: 3, text: 'Cantidad de expedientes por estado', handler: handleCountByState }
  ];

  return (
    <div className="welcome-options">
      {options.map(o => (
        /* eslint-disable-next-line react/jsx-handler-names */
        <button key={o.id} type="button" className="welcome-option-button" onClick={o.handler}>
          {o.text}
        </button>
      ))}
    </div>
  );
};

WelcomeOptions.propTypes = {
  actionProvider: PropTypes.shape({
    echoUser: PropTypes.func.isRequired,
    sendToApi: PropTypes.func.isRequired
  }).isRequired
};

export default WelcomeOptions;
