import * as Accordion from '@radix-ui/react-accordion';
import i18next from 'i18next';

import { ROLES } from '#constants/users';
import { AccordionTrigger, AccordionContent } from '#components/Accordion';

const { ADMIN, LAWYER } = ROLES;

function RoleInformation() {
  return (
    <Accordion.Root type="single" collapsible className="flex flex-col">
      <Accordion.Item value="filter" className="group flex flex-col bg-white">
        <AccordionTrigger className="flex w-full items-start justify-between pb-10 pt-1 font-barlow text-xl font-bold text-neutral-600 data-[state='open']:pb-6">
          {i18next.t('WorkspaceInfo:roleInformation')}
        </AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 pb-9 text-base text-neutral-600">
          {[ADMIN, LAWYER].map(role => (
            <div key={role} className="text-justify">
              <strong className="font-bold">{i18next.t(`Workspace:role${role}`)}:</strong>{' '}
              {i18next.t(`Workspace:tooltip${role}`)}
            </div>
          ))}
        </AccordionContent>
      </Accordion.Item>
    </Accordion.Root>
  );
}

export default RoleInformation;
