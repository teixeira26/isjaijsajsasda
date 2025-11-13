import styles from './styles.module.scss';

export const addStyleToHeaders = headers => headers.map(header => ({ ...header, className: styles.header }));
