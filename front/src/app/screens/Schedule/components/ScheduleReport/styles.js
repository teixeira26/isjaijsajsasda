import { StyleSheet } from '@react-pdf/renderer';

export const styles = StyleSheet.create({
  page: {
    flexDirection: 'col',
    justifyContent: 'space-between',
    borderTop: '6px solid #117F8D',
    backgroundColor: '#FFFFFF',
    paddingTop: 15,
    paddingHorizontal: 24,
    paddingBottom: 24
  },
  title: {
    textTransform: 'uppercase',
    fontFamily: 'Barlow',
    justifyContent: 'center',
    alignItems: 'center',
    fontSize: 18,
    fontWeight: 700,
    textAlign: 'center',
    color: '#117F8D',
    marginBottom: 20
  },
  dateContainer: {
    marginBottom: 16
  },
  dateTitleContainer: {
    height: 36,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: '#E9EBEE',
    borderRadius: 6,
    paddingHorizontal: 16,
    marginBottom: 16
  },
  date: {
    fontFamily: 'Barlow',
    fontSize: 14,
    fontWeight: 700,
    color: '#2B3039',
    textTransform: 'lowercase'
  },
  fileContainer: {
    height: 'auto',
    display: 'flex',
    flexDirection: 'col',
    justifyContent: 'flex-start',
    border: '1px solid #E9EBEE',
    borderRadius: 8,
    padding: 8,
    marginBottom: 16
  },
  fileTitle: {
    fontFamily: 'Nunito Sans',
    fontSize: 12,
    fontWeight: 700,
    padding: 8
  },
  header: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D6FFF8',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginTop: 4
  },
  headerText: {
    fontFamily: 'Nunito Sans',
    color: '#2B3039',
    fontSize: 12,
    fontWeight: 700
  },
  text: {
    fontFamily: 'Nunito Sans',
    color: '#2B3039',
    fontSize: 12,
    fontWeight: 400
  },
  square: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 4,
    backgroundColor: '#117F8D'
  },
  footer: {
    height: 12,
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  footerText: {
    height: 12,
    fontFamily: 'Nunito Sans',
    fontWeight: 400,
    fontSize: 8,
    color: '#6B7280'
  }
});
