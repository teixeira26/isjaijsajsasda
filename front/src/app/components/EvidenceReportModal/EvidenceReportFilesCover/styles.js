import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  page: {
    flexDirection: 'col',
    justifyContent: 'space-between',
    borderTop: '6px solid #117F8D',
    backgroundColor: '#FFFFFF',
    paddingTop: 15,
    paddingHorizontal: 48,
    paddingBottom: 24
  },
  container: { justifyContent: 'center', alignItems: 'center', height: '100%' },
  title: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    justifyContent: 'center',
    alignItems: 'center',
    height: 24,
    fontSize: 18,
    fontWeight: 700,
    textAlign: 'center',
    color: '#117F8D',
    marginBottom: 24
  },
  subtitle: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: 700,
    color: '#312E2E',
    height: 24
  },
  part: {
    textTransform: 'capitalize',
    fontFamily: 'Barlow',
    textAlign: 'center',
    fontSize: 14,
    fontWeight: 400,
    color: '#312E2E',
    height: 24
  }
});
