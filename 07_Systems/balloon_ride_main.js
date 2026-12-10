import { Script, Entity } from 'playcanvas';
import { BalloonRideTier } from './balloon_ride_tier.js';
import { BalloonRideInput } from './balloon_ride_input.js';
import { BalloonRideControls } from './balloon_ride_controls.js';
import { BalloonRideWind } from './balloon_ride_wind.js';
import { BalloonRidePhysics } from './balloon_ride_physics.js';
import { BalloonRideCameras } from './balloon_ride_cameras.js';
import { BalloonRideCinematic } from './balloon_ride_cinematic.js';
import { BalloonRideRide } from './balloon_ride_ride.js';
import { BalloonRideTimeOfDay } from './balloon_ride_time_of_day.js';
import { BalloonRideLightPasses } from './balloon_ride_light_passes.js';
import { BalloonRidePost } from './balloon_ride_post.js';
import { BalloonRideFlightAudio } from './balloon_ride_flight_audio.js';

export class BalloonRideMain extends Script {
  static scriptName = 'balloonRideMain';

  balloonEntity = null;
  cameraEntity = null;
  sunEntity = null;

  initialize() {
    this.entity.addComponent('script');
    this.entity.script.create(BalloonRideTier);
    this.entity.script.create(BalloonRideInput);
    this.entity.script.create(BalloonRideControls);
    this.entity.script.create(BalloonRidePost);
    this.entity.script.create(BalloonRideFlightAudio);

    if (!this.balloonEntity) {
      this.balloonEntity = new Entity('balloon_ride_player_balloon');
      this.app.root.addChild(this.balloonEntity);
    }
    this.balloonEntity.addComponent('script');
    this.balloonEntity.script.create(BalloonRideWind);
    this.balloonEntity.script.create(BalloonRidePhysics);
    this.balloonEntity.script.create(BalloonRideRide);

    if (this.cameraEntity) {
      this.cameraEntity.addComponent('script');
      const cams = this.cameraEntity.script.create(BalloonRideCameras);
      cams.targetEntity = this.balloonEntity;
      const cine = this.cameraEntity.script.create(BalloonRideCinematic);
      cine.targetEntity = this.balloonEntity;
      cine.cameraEntity = this.cameraEntity;
    }

    if (this.sunEntity) {
      this.sunEntity.addComponent('script');
      const tod = this.sunEntity.script.create(BalloonRideTimeOfDay);
      tod.sunEntity = this.sunEntity;
      tod.cameraEntity = this.cameraEntity;
      const lp = this.sunEntity.script.create(BalloonRideLightPasses);
      lp.sunEntity = this.sunEntity;
    }

    this.app.fire('balloon_ride:main_initialized');
  }
}
