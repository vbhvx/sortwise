import { redirect } from 'next/navigation';

// Unknown address: the dashboard decides (signed in) or sends the visitor to login (signed out).
export default function UnknownRoute() {
  redirect('/dashboard');
}
