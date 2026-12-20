import { PageHeader, type PageHeaderProps } from './PageHeader';

export type TopHeaderProps = PageHeaderProps;

export function TopHeader(props: TopHeaderProps) {
  return <PageHeader {...props} />;
}
