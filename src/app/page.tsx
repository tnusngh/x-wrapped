import App from "@/components/App";
import { dataMode, payOptions, signInEnabled, WRAPPED_YEAR } from "@/lib/data";

// Server component: works out (privately, on the server) whether a real X key is configured,
// then hands the page to the interactive client app.
export default function Page() {
  return <App mode={dataMode()} year={WRAPPED_YEAR} signIn={signInEnabled()} pay={payOptions()} />;
}
