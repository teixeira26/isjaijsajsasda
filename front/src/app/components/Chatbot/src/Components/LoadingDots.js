import '../../Styles/LoadingDots.css';
import React from 'react';

const LoadingDots = () => (
  <div className="loading-container">
    {' '}
    <span>Aguarde por favor</span> <span className="dots" />
  </div>
);

export default LoadingDots;
