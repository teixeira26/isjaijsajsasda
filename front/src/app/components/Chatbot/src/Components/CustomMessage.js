// src/components/CustomMessage.jsx
import React, { useEffect, useState } from 'react';
import moment from 'moment';
import styled from 'styled-components';
import PropTypes from 'prop-types';

const BotMessageContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  position: relative;
  margin-bottom: 25px;
`;

const UserMessageContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  position: relative;
  margin-bottom: 25px;
`;

const MessageTime = styled.div`
  font-size: 11px;
  color: #999;
  margin-top: 5px;
  margin-left: 15px;
  align-self: flex-start;
  white-space: nowrap;
`;

const UserMessageTime = styled(MessageTime)`
  margin-right: 10px;
  margin-left: unset;
  align-self: flex-end;
`;

export const CustomBotMessage = props => {
  const { message, children, loading, widget } = props;
  const [messageTime, setMessageTime] = useState('');

  useEffect(() => {
    setMessageTime(moment(message.createdAt || new Date()).format('h:mm a'));
  }, [message]);

  // Nueva lógica para mostrar saltos de línea
  const renderMessageWithLineBreaks = text => {
    if (!text) {
      return null;
    }
    const lines = text.split('\n');
    return lines.map((line, idx) => (
      <React.Fragment key={line || `empty-line-${idx}`}>
        {line}
        {idx !== lines.length - 1 && <br />}
      </React.Fragment>
    ));
  };

  return (
    <>
      {message && (
        <BotMessageContainer>
          {widget ? (
            children
          ) : (
            <div className="react-chatbot-kit-chat-bot-message">
              <span>{renderMessageWithLineBreaks(message.message || message)}</span>
            </div>
          )}

          {!(loading && widget === 'loadingMessage') && <MessageTime>{messageTime}</MessageTime>}
        </BotMessageContainer>
      )}
    </>
  );
};

CustomBotMessage.propTypes = {
  children: PropTypes.node,
  loading: PropTypes.bool,
  message: PropTypes.shape({
    createdAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    message: PropTypes.string
  }),
  widget: PropTypes.string
};

export const CustomUserMessage = props => {
  const { message } = props;
  const [messageTime, setMessageTime] = useState('');

  useEffect(() => {
    setMessageTime(moment(message.createdAt || new Date()).format('h:mm a'));
  }, [message]);

  // Mostrar el texto correctamente, sea string o objeto
  const getMessageText = msg => {
    if (!msg) {
      return '';
    }
    if (typeof msg === 'string') {
      return msg;
    }
    if (typeof msg === 'object' && msg.message) {
      return msg.message;
    }
    return '';
  };

  return (
    <UserMessageContainer>
      <div className="react-chatbot-kit-chat-user-message">{getMessageText(message)}</div>
      <UserMessageTime>{messageTime}</UserMessageTime>
    </UserMessageContainer>
  );
};

CustomUserMessage.propTypes = {
  message: PropTypes.shape({
    createdAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    message: PropTypes.string
  })
};
