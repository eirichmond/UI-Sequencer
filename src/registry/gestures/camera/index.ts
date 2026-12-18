import { z } from 'zod';
import { defineGesture } from '../../types';

/**
 * A camera move with no other action: zoom or pan while nothing else happens.
 * The move itself is the action's Camera setting; this gesture just holds the
 * scene still for the action's duration. Any target can be the zoom anchor.
 */
const cameraSchema = z.object({});
type CameraProps = z.infer<typeof cameraSchema>;

export default defineGesture<CameraProps>({
  id: 'camera',
  label: 'Camera only',
  schema: cameraSchema,
  defaultProps: {},
  needsTarget: false,
  minDurationSec: () => 0.1,
  apply: ({ prev }) => prev,
});
