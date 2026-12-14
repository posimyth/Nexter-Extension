import { Provider } from "react-redux";
import reducer from "./slice";

const { configureStore } = require("@reduxjs/toolkit");
const store = configureStore({ reducer });

export const Providers = ({ children }) => {
    return <Provider store={store}>{children}</Provider>;
};
