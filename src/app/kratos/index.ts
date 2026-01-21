import {
  Configuration,
  FrontendApi,
  UiContainer,
  UiNodeInputAttributes,
} from "@ory/kratos-client";

export interface KratosComponentConfig {
  baseUrl: string;
}

const frontend_api = new FrontendApi(
  new Configuration({
    basePath:
      (typeof window === "undefined"
        ? process.env.KRATOS_PRIVATE_URL
        : process.env.NEXT_PUBLIC_KRATOS_URL) ||
      "http://localhost:4433",
  })
);

const getCsrfToken = (ui: UiContainer) => {
  const csrf_token_node = ui.nodes.filter(
    (node) =>
      node.type === "input" &&
      (node.attributes as UiNodeInputAttributes).name === "csrf_token"
  );
  let token = "";
  if (csrf_token_node && csrf_token_node.length == 1) {
    token = (csrf_token_node[0].attributes as UiNodeInputAttributes).value;
  }

  return token;
};

export { frontend_api, getCsrfToken };
