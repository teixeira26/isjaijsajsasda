import i18next from 'i18next';

function SearchingFile() {
  return (
    <div className="flex h-28 w-full flex-col items-center justify-center rounded-lg bg-neutral-100">
      <h5 className="text-center font-barlow text-base font-bold text-neutral-500">
        {i18next.t('PublicFileImport:searchingFile')}
      </h5>
      <p className="text-center text-sm font-normal text-neutral-500">
        {i18next.t('PublicFileImport:thisCanTakeSomeMinutes')}
      </p>
    </div>
  );
}

export default SearchingFile;
