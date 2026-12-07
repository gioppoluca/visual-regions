import { PondSpriteGroup } from "./sprite-group.js";
/** Atlas frames are static stone variants; positions and frames never advance. */
export class ShoreGroup extends PondSpriteGroup {
  static boundary = true;
  static animated = false;
}
