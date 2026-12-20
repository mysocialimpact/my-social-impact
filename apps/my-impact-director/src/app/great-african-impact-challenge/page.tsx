import {
  Campaign,
  metadataFor,
  type Props,
} from "../great-british-impact-challenge/campaign";
export const dynamic = "force-dynamic";
export async function generateMetadata(props: Props) {
  return metadataFor("africa", props);
}
export default function Page(props: Props) {
  return <Campaign {...props} region="africa" />;
}
