import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/ChatbotOptions.css';

const FileNewsNext = ({ actionProvider }) => {
  const options = [
    {
      text: '¿Cuál ha sido esa novedad?',
      handleClick: () => actionProvider.handleFileNewsDetail(),
      id: 1
    }
  ];

  return (
    <div className="file-news-next">
      {options.map(option => (
        <button key={option.id} type="button" onClick={option.handleClick} className="welcome-option-button">
          {option.text}
        </button>
      ))}
    </div>
  );
};

FileNewsNext.propTypes = {
  actionProvider: PropTypes.shape({
    handleFileNewsDetail: PropTypes.func.isRequired
  }).isRequired
};

export default FileNewsNext;
