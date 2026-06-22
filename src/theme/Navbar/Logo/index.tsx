import React, { type ReactNode } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useThemeConfig } from '@docusaurus/theme-common';

function splitNavbarTitle(title: string): { main: string; accent: string | null } {
  const lastSpaceIndex = title.lastIndexOf(' ');

  if (lastSpaceIndex === -1) {
    return { main: title, accent: null };
  }

  return {
    main: title.slice(0, lastSpaceIndex),
    accent: title.slice(lastSpaceIndex + 1),
  };
}

export default function NavbarLogo(): ReactNode {
  const {
    navbar: { title: navbarTitle },
  } = useThemeConfig();
  const logoLink = useBaseUrl('/');
  const title = typeof navbarTitle === 'string' ? navbarTitle : 'Alvori Docs';
  const { main, accent } = splitNavbarTitle(title);

  return (
    <Link to={logoLink} className="navbar__brand" aria-label={title}>
      <b className="navbar__title text--truncate">
        <span className="textoria-navbar-title-main">{main}</span>
        {accent && <span className="textoria-navbar-title-accent"> {accent}</span>}
      </b>
    </Link>
  );
}
