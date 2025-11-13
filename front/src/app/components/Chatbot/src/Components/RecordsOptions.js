// src/Components/RecordsOptions.jsx
import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/ChatbotOptions.css';

const RecordsOptions = ({ actionProvider, payload }) => {
  // Si el backend devolvió sugerencias: payload = { options: ["texto1", "texto2", ...] }
  const dynamicOptions =
    Array.isArray(payload?.options) && payload.options.length
      ? payload.options.map((text, idx) => ({
          id: idx + 1,
          text,
          handleClick: () => {
            // (opcional) mostrar el eco del usuario
            actionProvider?.echoUser?.(text);
            // enviar a la API
            actionProvider.sendToApi(text);
          }
        }))
      : null;

  // Fallback a tus opciones estáticas si no vino payload dinámico
  const staticOptions = [
    {
      id: 1,
      text: '¿Podrías decirme cuántas causas tengo actualmente en trámite?',
      handleClick: () => {
        const t = '¿Podrías decirme cuántas causas tengo actualmente en trámite?';
        actionProvider?.echoUser?.(t);
        actionProvider.sendToApi(t);
      }
    },
    {
      id: 2,
      text: '¿Podrías decirme cuáles son las causas que no han tenido movimientos en los últimos 6 meses?',
      handleClick: () => {
        const t =
          '¿Podrías decirme cuáles son las causas que no han tenido movimientos en los últimos 6 meses?';
        actionProvider?.echoUser?.(t);
        actionProvider.sendToApi(t);
      }
    },
    {
      id: 3,
      text: '¿Ha tenido novedades en los últimos 6 meses el expediente nro. 30471/2003?',
      handleClick: () => {
        const t = '¿Ha tenido novedades en los últimos 6 meses el expediente nro. 30471/2003?';
        actionProvider?.echoUser?.(t);
        actionProvider.sendToApi(t);
      }
    },
    {
      id: 4,
      text: '¿Se ha dejado nota en el último mes en el expediente 60538/2017?',
      handleClick: () => {
        const t = '¿Se ha dejado nota en el último mes en el expediente 60538/2017?';
        actionProvider?.echoUser?.(t);
        actionProvider.sendToApi(t);
      }
    }
  ];

  const options = dynamicOptions || staticOptions;

  return (
    <div className="welcome-options">
      {options.map(option => (
        <button key={option.id} type="button" onClick={option.handleClick} className="welcome-option-button">
          {option.text}
        </button>
      ))}
    </div>
  );
};

RecordsOptions.propTypes = {
  actionProvider: PropTypes.shape({
    sendToApi: PropTypes.func.isRequired,
    echoUser: PropTypes.func
  }).isRequired,
  payload: PropTypes.shape({
    options: PropTypes.arrayOf(PropTypes.string)
  })
};

export default RecordsOptions;
