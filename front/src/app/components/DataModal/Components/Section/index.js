import { arrayOf, shape, string } from 'prop-types';

import Field from '../Field';
import styles from '../../styles.module.scss';

function Section({ sectionTitle, fields }) {
  return (
    <div>
      {sectionTitle && <p className={styles.sectionTitle}>{sectionTitle}</p>}
      {fields.map(({ label, value }) => (
        <Field key={label} label={label} value={value} />
      ))}
    </div>
  );
}

Section.propTypes = {
  fields: arrayOf(
    shape({
      label: string,
      value: string
    })
  ),
  sectionTitle: string
};

export default Section;
