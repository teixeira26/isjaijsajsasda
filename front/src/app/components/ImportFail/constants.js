import ImportFailButtons from './components/ImportFailButtons';
import ImportFailDescription from './components/ImportFailDescription';
import styles from './styles.module.scss';

export const getRows = (onCancel, onRetry, fileNotFound) => [
  {
    id: 'importFailFirstRow',
    rowClassName: styles.firstRow,
    Component: () => <ImportFailDescription fileNotFound={fileNotFound} />
  },
  {
    id: 'importFailSecondRow',
    rowClassName: styles.secondRow,
    Component: () => <ImportFailButtons onCancel={onCancel} onRetry={onRetry} />
  }
];
