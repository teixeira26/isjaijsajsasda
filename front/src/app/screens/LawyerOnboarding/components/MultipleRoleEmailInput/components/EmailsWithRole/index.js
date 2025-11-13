import { arrayOf, func, shape } from 'prop-types';

import { isEmptyElement } from '#utils/array';
import Badge from '#components/Badge';
import StatusBadge from '#components/StatusBadge';

import { STATUS_LABEL, STATUS_STYLES } from './constants';

function EmailsWithRole({ emails, removeEmail }) {
  return (
    !isEmptyElement(emails) && (
      <div className="max-h-28 w-full overflow-auto">
        {emails.map(({ email, role: chosenRole, inviteId }) => (
          <div key={inviteId} className="flex flex-row items-center justify-start gap-6">
            <Badge
              className="!h-6 !w-56 !justify-between"
              value={email}
              valueClassName="text-ellipsis font-regular text-neutral-700 text-sm"
              intent="gray"
              onClick={removeEmail(inviteId)}
            />
            <StatusBadge value={chosenRole} statusStyles={STATUS_STYLES} statusLabel={STATUS_LABEL} />
          </div>
        ))}
      </div>
    )
  );
}

EmailsWithRole.propTypes = {
  emails: arrayOf(shape({})),
  removeEmail: func
};

export default EmailsWithRole;
