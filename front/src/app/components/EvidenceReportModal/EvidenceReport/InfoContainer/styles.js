import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  infoContainer: {
    flexDirection: 'col',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 28,
    paddingVertical: 4,
    marginBottom: 32,
    gap: 4,
    border: '1px solid #117F8D',
    borderRadius: 8
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 4,
    minHeight: 20
  },
  infoDot: {
    width: 4,
    height: 4,
    borderRadius: '50%',
    backgroundColor: '#353536',
    marginRight: 4
  },
  infoTitle: {
    fontFamily: 'Nunito Sans',
    fontSize: 12,
    color: '#312E2E'
  },
  infoText: {
    fontFamily: 'Nunito Sans',
    flexDirection: 'row',
    textTransform: 'uppercase',
    fontSize: 12,
    fontWeight: 700,
    color: '#312E2E'
  }
});
