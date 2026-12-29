import TbApp from "./ds/tb-app";
import "./ds/tb.scss";

import { Providers } from "./redux/provider";

function App() {
  return (<Providers>
        <TbApp />
      </Providers>)
}
export default App;
