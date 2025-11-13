import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'col',
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: 236
  },
  typeTitle: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    fontWeight: 700,
    fontSize: 14,
    height: 24,
    color: '#312E2E',
    width: '100%'
  },
  header: {
    height: 20,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D6FFF8',
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 8
  },
  headerText: {
    fontFamily: 'Nunito Sans',
    textAlign: 'center',
    textTransform: 'uppercase',
    color: '#2B3039',
    fontSize: 12,
    fontWeight: 700,
    gap: 16
  },
  row: {
    height: 30,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2F6F6',
    paddingHorizontal: 8,
    borderRadius: 12,
    marginTop: 6
  }
});
