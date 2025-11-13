// src/components/ChatbotWrapper.js
import React, { useState } from 'react';
import { useSelector } from 'react-redux';

import chatIcon from '../../SvgsAndImages/chat-bubble-svgrepo-com.svg';

import ChatbotComponent from './Chatbot';

import '../../Styles/Chatbot.css';

const ChatbotWrapper = () => {
  const [isOpen, setIsOpen] = useState(false);
  const currentUser = useSelector(state => state.auth.currentUser);

  // Obtener el nombre del usuario o usar un valor por defecto
  const userName = currentUser?.name || 'Usuario';
  // eslint-disable-next-line no-underscore-dangle
  const userId = currentUser?.id || currentUser?._id || null;

  const toggleChatbot = () => {
    setIsOpen(prev => !prev);
  };

  const closeChatbot = () => {
    setIsOpen(false);
  };

  return (
    <>
      <div className={`chatbot-container ${isOpen ? 'is-open' : ''}`}>
        <ChatbotComponent handleClose={closeChatbot} userName={userName} userId={userId} />
      </div>

      <button
        type="button"
        className={`chatbot-toggle-button ${isOpen ? 'is-hidden' : ''}`}
        onClick={toggleChatbot}>
        <img src={chatIcon} alt="Abrir chatbot" />
      </button>
    </>
  );
};

export default ChatbotWrapper;
