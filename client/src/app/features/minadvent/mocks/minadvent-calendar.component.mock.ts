import { convertToParamMap } from '@angular/router';

export const MINADVENT_ACTIVATED_ROUTE_MOCK = {
  snapshot: {
    paramMap: convertToParamMap({}),
  },
};

export const MINADVENT_ROUTER_MOCK = {
  navigate: vi.fn().mockName('navigate').mockResolvedValue(true),
};
