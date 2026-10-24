import Image from 'next/image';

const logoFragments = [
  'loading-logo-fragment--top-left',
  'loading-logo-fragment--top-right',
  'loading-logo-fragment--bottom-left',
  'loading-logo-fragment--bottom-right',
];

export function LoadingLogo() {
  return (
    <span aria-hidden="true" className="loading-logo relative inline-block h-8 w-8 shrink-0">
      {logoFragments.map((fragment) => (
        <Image
          key={fragment}
          src="/images/megatron-icon.png"
          alt=""
          width={32}
          height={32}
          className={`loading-logo-fragment ${fragment}`}
        />
      ))}
    </span>
  );
}
