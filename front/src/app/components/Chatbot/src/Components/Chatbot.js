// src/components/Chatbot.js
import React from 'react';
import PropTypes from 'prop-types';
import Chatbot from 'react-chatbot-kit';
import 'react-chatbot-kit/build/main.css';
import '../../Styles/Chatbot.css';

import createConfig from '../ChatbotConfig';
import ActionProvider from '../ActionProvider';
import MessageParser from '../MessageParser';

const ChatbotComponent = ({ handleClose, userName }) => {
  const config = createConfig(userName);

  const extendedConfig = {
    ...config,
    customComponents: {
      ...config.customComponents,
      header: props => <config.customComponents.header {...props} handleClose={handleClose} />
    }
  };

  return (
    <div className="chatbot-wrapper">
      <Chatbot config={extendedConfig} actionProvider={ActionProvider} messageParser={MessageParser} />
    </div>
  );
};

ChatbotComponent.propTypes = {
  handleClose: PropTypes.func.isRequired,
  userName: PropTypes.string.isRequired
};

export default ChatbotComponent;
