import { arrayOf, objectOf, string } from 'prop-types';
import cn from 'classnames';

import MappingFormInput from '#components/MappingFormInput';

import styles from './style.module.scss';

const InputWithLinks = ({ links, linkContainerClassName, linkClassName, ...inputProps }) => {
  const generateLink = ({ name, href }) => (
    <a key={name} className={cn(linkClassName, styles.link)} href={href}>
      {name}
    </a>
  );

  return (
    <>
      <MappingFormInput {...inputProps} />
      <div className={cn(linkContainerClassName, styles.linkContainer)}>{links.map(generateLink)}</div>
    </>
  );
};

InputWithLinks.propTypes = {
  linkClassName: string,
  linkContainerClassName: string,
  links: arrayOf(
    objectOf({
      name: string,
      href: string
    })
  )
};

export default InputWithLinks;
