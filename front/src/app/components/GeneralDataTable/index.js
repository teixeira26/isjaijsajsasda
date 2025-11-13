import { Fragment } from 'react';

import { generalData as generalDataPropTypes } from '#propTypes/file';

import { TABLES } from './constants';

function GeneralDataTables() {
  return (
    <div className="bg-table-row px-6 py-12">
      {TABLES.map(({ id, Component, title, titleClassName }) => (
        <Fragment key={id}>
          <p className={titleClassName}>{title}</p>
          <Component />
        </Fragment>
      ))}
    </div>
  );
}

GeneralDataTables.propTypes = generalDataPropTypes;

export default GeneralDataTables;
