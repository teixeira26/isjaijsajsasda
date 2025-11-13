import React from 'react';
import PropTypes from 'prop-types';
import '../../Styles/FileLink.css';

const FileLink = ({ text, payload, onClick }) => {
  const href = payload?.href;
  if (!href) {
    return null;
  }

  const label = text || payload?.filename || '📎 Descargar';

  return (
    <a className="file-link" href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
      {label}
    </a>
  );
};

FileLink.propTypes = {
  payload: PropTypes.shape({
    filename: PropTypes.string,
    href: PropTypes.string
  }),
  text: PropTypes.string,
  onClick: PropTypes.func
};

export default FileLink;
