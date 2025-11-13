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
    marginBottom: 12
  },
  normalEvidenceContainer: {
    flexDirection: 'col',
    justifyContent: 'center',
    alignItems: 'center',
    width: 222
  },
  typeTitle: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    fontWeight: 700,
    fontSize: 14,
    height: 24,
    color: '#312E2E',
    width: '100%'
  }
});
