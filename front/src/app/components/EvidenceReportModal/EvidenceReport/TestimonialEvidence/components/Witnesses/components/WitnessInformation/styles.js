import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  container: {
    flexDirection: 'col',
    width: 222,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginTop: 16
  },
  title: {
    width: 76,
    height: 24,
    backgroundColor: '#F2F6F6',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center'
  },
  titleText: {
    fontFamily: 'Barlow',
    fontSize: 12,
    fontWeight: 700,
    color: '#2B3039'
  },
  infoContainer: {
    marginTop: 8,
    flexDirection: 'col',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    gap: 8
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    gap: 4,
    minHeight: 26
  },
  rowText: {
    fontFamily: 'Nunito Sans',
    fontSize: 12,
    color: '#312E2E',
    fontWeight: 400
  }
});
