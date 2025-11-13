import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'col',
    justifyContent: 'flex-start'
  },
  title: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    fontWeight: 700,
    fontSize: 14,
    height: 24,
    color: '#312E2E',
    width: '100%'
  },
  audienceDateContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
    backgroundColor: '#D6FFF8',
    height: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    gap: 4
  },
  audienceDate: {
    fontFamily: 'Nunito Sans',
    fontSize: 12,
    color: '#353536'
  }
});
