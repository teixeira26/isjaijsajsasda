import { string } from 'prop-types';

import ProfilePictureContainer from '#components/ProfilePictureContainer';

function ProfilePictureField({ firstText, secondText, ...props }) {
  return (
    <div className="flex flex-row items-center justify-start gap-4 pb-9">
      <ProfilePictureContainer
        {...props}
        pictureClassName="!m-0 relative !h-20 !w-20"
        editButtonClassName="!absolute !w-8 !h-8 !-bottom-[3px] !left-[45px]"
      />
      <div className="flex flex-col items-start justify-start gap-2">
        <p className="text-sm font-bold text-neutral-700">{firstText}</p>
        <p className="text-xs font-normal text-neutral-700">{secondText}</p>
      </div>
    </div>
  );
}

ProfilePictureField.propTypes = {
  firstText: string,
  secondText: string
};

export default ProfilePictureField;
