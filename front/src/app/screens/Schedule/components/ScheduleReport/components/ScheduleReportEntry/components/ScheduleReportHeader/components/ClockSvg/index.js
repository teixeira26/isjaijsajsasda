import { Path, Svg } from '@react-pdf/renderer';

function ClockSvg() {
  return (
    <Svg width="16" height="16" viewBox="0 0 16 16" style={{ marginRight: 4 }}>
      <Path
        d="M8 5.33333V8L10 10M14 8C14 11.3137 11.3137 14 8 14C4.68629 14 2 11.3137 2 8C2 4.68629 4.68629 2 8 2C11.3137 2 14 4.68629 14 8Z"
        style={{
          stroke: '#2B3039',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
          strokeLinejoin: 'round'
        }}
      />
    </Svg>
  );
}

export default ClockSvg;
