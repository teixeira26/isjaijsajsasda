// src/app/components/Chatbot/src/Components/CustomHeader.jsx
import React, { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';

// Asegúrate de tener un SVG o PNG blanco de tu robot
import robotIcon from '../../SvgsAndImages/robot.png';
// Asegúrate de tener un SVG o PNG blanco para el icono de información
import infoIcon from '../../SvgsAndImages/iachat-info-icon.svg';
// Asegúrate de tener un SVG o PNG blanco para la 'X' de cerrar
import closeIcon from '../../SvgsAndImages/close-circle-svgrepo-com.svg';

// Styled-components para el contenedor principal del header personalizado
const HeaderWrapper = styled.div`
  box-sizing: border-box;
  font-family: 'Barlow', sans-serif;
  height: 64px; /* Altura fija del header */
  background-color: #117f8d; /* Color de fondo teal como en la imagen */
  border-radius: 10px 10px 0 0; /* Bordes superiores redondeados */
  display: flex;
  align-items: center;
  justify-content: space-between; /* Espacia los elementos a los extremos */
  padding: 0 15px; /* Padding horizontal para el contenido */
  color: #fff; /* Color de texto general */
`;

// Contenedor para el icono del robot y el título
const LeftSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px; /* Espacio entre el icono del robot y el título */
`;

// Estilos para el contenedor circular del icono del robot
const RobotIconContainer = styled.div`
  width: 48px; /* Ajusta el tamaño del contenedor si tu imagen es más grande o pequeña */
  height: 48px;
  border-radius: 50%;
  /* Si tu imagen ya es un círculo con fondo verde claro, no necesitas background-color aquí */
  /* background-color: #fff; */
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

// Estilos para la imagen del robot dentro del círculo
const RobotImage = styled.img`
  width: 100%; /* La imagen ocupará todo el contenedor circular */
  height: 100%;
  object-fit: contain; /* Asegura que la imagen se ajuste sin recortarse, manteniendo su aspecto */
  /* Si la imagen es un SVG y quieres colorearla: */
  /* filter: invert(100%) sepia(0%) saturate(0%) hue-rotate(0deg) brightness(100%) contrast(100%); */
`;

// Estilos para el título "Ubuntulaw IA"
const Title = styled.h2`
  color: #fff;
  font-family: 'Barlow', sans-serif;
  font-size: 20px; /* Tamaño de fuente del título */
  margin: 0; /* Elimina márgenes por defecto */
  white-space: nowrap; /* Evita que el texto se rompa en varias líneas */
`;

// Contenedor para los iconos de la derecha (info y cerrar)
const RightIcons = styled.div`
  display: flex;
  align-items: center;
  gap: 15px; /* Espacio entre el icono de info y el botón de cerrar */
`;

// Contenedor para el tooltip y el icono de información
const TooltipWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  cursor: pointer;
  z-index: 10;
`;

// Estilos para el icono de información
const InfoIconStyled = styled.img`
  width: 20px;
  height: 20px;
  /* Quitar filtro para que respete el color del SVG */
`;

// Estilos para el texto del tooltip
const TooltipTextPortal = styled.div`
  display: block;
  max-width: 400px;
  min-width: 200px;
  min-height: 40px;
  background-color: #fff;
  color: #444;
  border-radius: 10px;
  padding: 14px 16px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  font-size: 15px;
  font-family: 'Nunito Sans', 'Barlow', Arial, sans-serif;
  overflow-wrap: break-word;
  word-break: break-word;
  white-space: pre-line;
  position: relative;
  text-align: left;
`;

// Estilos para la flecha del tooltip
const TooltipArrowPortal = styled.div`
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 14px solid transparent;
  border-right: 14px solid transparent;
  border-top: 10px solid #fff;
`;

// Estilos para el botón de cerrar (la 'X')
const CloseButton = styled.button`
  background: none;
  border: none;
  /* color: #fff; */ /* Ya no lo necesitamos si usamos una imagen SVG */
  /* font-size: 20px; */ /* Ya no lo necesitamos si usamos una imagen SVG */
  cursor: pointer;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 12; /* Asegura que la X esté siempre visible y cliqueable */
`;

// Estilos para el portal del tooltip
const TooltipPortalContainer = styled.div`
  position: fixed;
  z-index: 20000;
  pointer-events: none;
  transform: translate(-50%, 0);
`;

// Estilos para el icono de cerrar
const CloseIcon = styled.img`
  width: 20px;
  height: 20px;
`;

export const CustomHeader = ({
  title = 'Ubuntulaw IA',
  tooltipMessage = 'Ubuntu IA es un asistente virtual basado en inteligencia artificial.',
  // Prop para manejar el cierre del chatbot
  handleClose
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const infoIconRef = useRef(null);
  const tooltipRef = useRef(null);

  useEffect(() => {
    if (showTooltip && infoIconRef.current && tooltipRef.current) {
      const rect = infoIconRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const tooltipHeight = tooltipRect.height;
      const flechaHeight = 10;
      const left = rect.left + window.scrollX;
      const top = rect.top + window.scrollY - tooltipHeight - flechaHeight;
      setTooltipPos({
        top,
        left
      });
    }
  }, [showTooltip]);

  // Renderizado del tooltip en portal
  // prettier-ignore
  const tooltipPortal = showTooltip
    ? ReactDOM.createPortal(
      <TooltipPortalContainer style={{ top: tooltipPos.top, left: tooltipPos.left }}>
        <TooltipTextPortal ref={tooltipRef}>
          {tooltipMessage}
          <TooltipArrowPortal />
        </TooltipTextPortal>
      </TooltipPortalContainer>,
      document.body
    )
    : null;

  return (
    <HeaderWrapper>
      <LeftSection>
        <RobotIconContainer>
          {/* Aquí se renderiza la imagen del robot */}
          <RobotImage src={robotIcon} alt="Chat Icon" />
        </RobotIconContainer>
        <Title>{title}</Title>
      </LeftSection>

      <RightIcons>
        {tooltipMessage && (
          <TooltipWrapper
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}>
            <InfoIconStyled ref={infoIconRef} src={infoIcon} alt="Info Icon" />
          </TooltipWrapper>
        )}
        {/* Botón de cierre */}
        <CloseButton onClick={handleClose}>
          <CloseIcon src={closeIcon} alt="Cerrar chat" />
        </CloseButton>
      </RightIcons>
      {tooltipPortal}
    </HeaderWrapper>
  );
};

CustomHeader.propTypes = {
  handleClose: PropTypes.func,
  title: PropTypes.string,
  tooltipMessage: PropTypes.string
};

export default CustomHeader;
