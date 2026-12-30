import{B as e,D as t,F as n,G as r,H as i,I as a,J as o,K as s,M as c,N as l,P as u,Q as d,S as f,T as p,U as m,W as h,X as ee,Y as g,Z as _,_ as te,b as v,d as ne,dt as y,et as re,ft as b,ht as ie,i as ae,it as oe,k as se,lt as ce,m as le,mt as x,n as ue,o as S,ot as C,p as de,pt as w,q as fe,r as pe,s as me,st as T,t as E,tt as D,ut as he,v as ge,w as _e,y as ve}from"./three.module-CXHzunbT.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var ye={type:`change`},be={type:`start`},xe={type:`end`},Se=new ee,Ce=new h,we=Math.cos(70*u.DEG2RAD),O=new b,k=2*Math.PI,A={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Te=1e-6,Ee=class extends ne{constructor(e,t=null){super(e,t),this.state=A.NONE,this.target=new b,this.cursor=new b,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:l.ROTATE,MIDDLE:l.DOLLY,RIGHT:l.PAN},this.touches={ONE:T.ROTATE,TWO:T.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new b,this._lastQuaternion=new o,this._lastTargetPosition=new b,this._quat=new o().setFromUnitVectors(e.up,new b(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new C,this._sphericalDelta=new C,this._scale=1,this._panOffset=new b,this._rotateStart=new y,this._rotateEnd=new y,this._rotateDelta=new y,this._panStart=new y,this._panEnd=new y,this._panDelta=new y,this._dollyStart=new y,this._dollyEnd=new y,this._dollyDelta=new y,this._dollyDirection=new b,this._mouse=new y,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Oe.bind(this),this._onPointerDown=De.bind(this),this._onPointerUp=ke.bind(this),this._onContextMenu=Ie.bind(this),this._onMouseWheel=Me.bind(this),this._onKeyDown=Ne.bind(this),this._onTouchStart=Pe.bind(this),this._onTouchMove=Fe.bind(this),this._onMouseDown=Ae.bind(this),this._onMouseMove=je.bind(this),this._interceptControlDown=Le.bind(this),this._interceptControlUp=Re.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.state=A.NONE,this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents();let e=this.domElement.getRootNode();e.removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),e.removeEventListener(`keyup`,this._interceptControlUp,{capture:!0}),this._controlActive=!1,this._pointers.length=0,this._pointerPositions={},this.domElement.style.touchAction=``,this.domElement.style.cursor=`auto`}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(ye),this.update(),this.state=A.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;O.copy(t).sub(this.target),O.applyQuaternion(this._quat),this._spherical.setFromVector3(O),this.autoRotate&&this.state===A.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=k:n>Math.PI&&(n-=k),r<-Math.PI?r+=k:r>Math.PI&&(r-=k),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(O.setFromSpherical(this._spherical),O.applyQuaternion(this._quatInverse),t.copy(this.target).add(O),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=O.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new b(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new b(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=O.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(Se.origin.copy(this.object.position),Se.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Se.direction))<we?this.object.lookAt(this.target):(Ce.setFromNormalAndCoplanarPoint(this.object.up,this.target),Se.intersectPlane(Ce,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Te||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Te||this._lastTargetPosition.distanceToSquared(this.target)>Te?(this.dispatchEvent(ye),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?k/60/60*this.autoRotateSpeed:k/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){O.setFromMatrixColumn(t,0),O.multiplyScalar(-e),this._panOffset.add(O)}_panUp(e,t){this.screenSpacePanning===!0?O.setFromMatrixColumn(t,1):(O.setFromMatrixColumn(t,0),O.crossVectors(this.object.up,O)),O.multiplyScalar(e),this._panOffset.add(O)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;O.copy(r).sub(this.target);let i=O.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(k*this._rotateDelta.x/t.clientHeight),this._rotateUp(k*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(k*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-k*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(k*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-k*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(k*this._rotateDelta.x/t.clientHeight),this._rotateUp(k*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new y,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function De(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function Oe(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function ke(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(xe),this.state=A.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y})}}function Ae(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case l.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=A.DOLLY;break;case l.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=A.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=A.ROTATE}break;case l.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=A.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=A.PAN}break;default:this.state=A.NONE}this.state!==A.NONE&&this.dispatchEvent(be)}function je(e){switch(this.state){case A.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case A.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case A.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e)}}function Me(e){this.enabled!==!1&&this.enableZoom!==!1&&this.state===A.NONE&&(e.preventDefault(),this.dispatchEvent(be),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(xe))}function Ne(e){this.enabled!==!1&&this._handleKeyDown(e)}function Pe(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case T.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=A.TOUCH_ROTATE;break;case T.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=A.TOUCH_PAN;break;default:this.state=A.NONE}break;case 2:switch(this.touches.TWO){case T.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=A.TOUCH_DOLLY_PAN;break;case T.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=A.TOUCH_DOLLY_ROTATE;break;default:this.state=A.NONE}break;default:this.state=A.NONE}this.state!==A.NONE&&this.dispatchEvent(be)}function Fe(e){switch(this._trackPointer(e),this.state){case A.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case A.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case A.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case A.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=A.NONE}}function Ie(e){this.enabled!==!1&&e.preventDefault()}function Le(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function Re(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var ze=new ae,Be=new b,Ve=class extends _e{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type=`LineSegmentsGeometry`,this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute(`position`,new ge([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute(`uv`,new ge([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(e){let t=this.attributes.instanceStart,n=this.attributes.instanceEnd;return t!==void 0&&(t.applyMatrix4(e),n.applyMatrix4(e),t.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let n;e instanceof Float32Array?n=e:Array.isArray(e)&&(n=new Float32Array(e));let r=new p(n,6,1);return this.setAttribute(`instanceStart`,new t(r,3,0)),this.setAttribute(`instanceEnd`,new t(r,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e){let n;e instanceof Float32Array?n=e:Array.isArray(e)&&(n=new Float32Array(e));let r=new p(n,6,1);return this.setAttribute(`instanceColorStart`,new t(r,3,0)),this.setAttribute(`instanceColorEnd`,new t(r,3,3)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new ie(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ae);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;e!==void 0&&t!==void 0&&(this.boundingBox.setFromBufferAttribute(e),ze.setFromBufferAttribute(t),this.boundingBox.union(ze))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new oe),this.boundingBox===null&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(e!==void 0&&t!==void 0){let n=this.boundingSphere.center;this.boundingBox.getCenter(n);let r=0;for(let i=0,a=e.count;i<a;i++)Be.fromBufferAttribute(e,i),r=Math.max(r,n.distanceToSquared(Be)),Be.fromBufferAttribute(t,i),r=Math.max(r,n.distanceToSquared(Be));this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&console.error(`THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.`,this)}}toJSON(){}};ue.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new y},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},E.line={uniforms:ce.merge([ue.common,ue.fog,ue.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = normalize( mix( start.xyz, end.xyz, 0.5 ) );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
				clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				// Find the closest points on the view ray and the line segment
				vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
				vec3 lineDir = worldEnd - worldStart;
				vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

				vec3 p1 = worldStart + lineDir * params.x;
				vec3 p2 = rayEnd * params.y;
				vec3 delta = p1 - p2;
				float len = length( delta );
				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};var He=class extends D{constructor(e){super({type:`LineMaterial`,uniforms:ce.clone(E.line.uniforms),vertexShader:E.line.vertexShader,fragmentShader:E.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(e)}get color(){return this.uniforms.diffuse.value}set color(e){this.uniforms.diffuse.value=e}get worldUnits(){return`WORLD_UNITS`in this.defines}set worldUnits(e){e===!0!==this.worldUnits&&(this.needsUpdate=!0),e===!0?this.defines.WORLD_UNITS=``:delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(e){this.uniforms.linewidth&&(this.uniforms.linewidth.value=e)}get dashed(){return`USE_DASH`in this.defines}set dashed(e){e===!0!==this.dashed&&(this.needsUpdate=!0),e===!0?this.defines.USE_DASH=``:delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(e){this.uniforms.dashScale.value=e}get dashSize(){return this.uniforms.dashSize.value}set dashSize(e){this.uniforms.dashSize.value=e}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(e){this.uniforms.dashOffset.value=e}get gapSize(){return this.uniforms.gapSize.value}set gapSize(e){this.uniforms.gapSize.value=e}get opacity(){return this.uniforms.opacity.value}set opacity(e){this.uniforms&&(this.uniforms.opacity.value=e)}get resolution(){return this.uniforms.resolution.value}set resolution(e){this.uniforms.resolution.value.copy(e)}get alphaToCoverage(){return`USE_ALPHA_TO_COVERAGE`in this.defines}set alphaToCoverage(e){this.defines&&(e===!0!==this.alphaToCoverage&&(this.needsUpdate=!0),e===!0?this.defines.USE_ALPHA_TO_COVERAGE=``:delete this.defines.USE_ALPHA_TO_COVERAGE)}},Ue=new w,We=new b,Ge=new b,j=new w,M=new w,N=new w,Ke=new b,qe=new n,P=new se,Je=new b,Ye=new ae,F=new oe,I=new w,L,R;function Xe(e,t,n){return I.set(0,0,-t,1).applyMatrix4(e.projectionMatrix),I.multiplyScalar(1/I.w),I.x=R/n.width,I.y=R/n.height,I.applyMatrix4(e.projectionMatrixInverse),I.multiplyScalar(1/I.w),Math.abs(Math.max(I.x,I.y))}function Ze(e,t){let n=e.matrixWorld,r=e.geometry,i=r.attributes.instanceStart,a=r.attributes.instanceEnd,o=Math.min(r.instanceCount,i.count);for(let r=0,s=o;r<s;r++){P.start.fromBufferAttribute(i,r),P.end.fromBufferAttribute(a,r),P.applyMatrix4(n);let o=new b,s=new b;L.distanceSqToSegment(P.start,P.end,s,o),s.distanceTo(o)<R*.5&&t.push({point:s,pointOnLine:o,distance:L.origin.distanceTo(s),object:e,face:null,faceIndex:r,uv:null,uv1:null})}}function Qe(e,t,n){let r=t.projectionMatrix,i=e.material.resolution,a=e.matrixWorld,o=e.geometry,s=o.attributes.instanceStart,c=o.attributes.instanceEnd,l=Math.min(o.instanceCount,s.count),d=-t.near;L.at(1,N),N.w=1,N.applyMatrix4(t.matrixWorldInverse),N.applyMatrix4(r),N.multiplyScalar(1/N.w),N.x*=i.x/2,N.y*=i.y/2,N.z=0,Ke.copy(N),qe.multiplyMatrices(t.matrixWorldInverse,a);for(let t=0,o=l;t<o;t++){if(j.fromBufferAttribute(s,t),M.fromBufferAttribute(c,t),j.w=1,M.w=1,j.applyMatrix4(qe),M.applyMatrix4(qe),j.z>d&&M.z>d)continue;if(j.z>d){let e=j.z-M.z,t=(j.z-d)/e;j.lerp(M,t)}else if(M.z>d){let e=M.z-j.z,t=(M.z-d)/e;M.lerp(j,t)}j.applyMatrix4(r),M.applyMatrix4(r),j.multiplyScalar(1/j.w),M.multiplyScalar(1/M.w),j.x*=i.x/2,j.y*=i.y/2,M.x*=i.x/2,M.y*=i.y/2,P.start.copy(j),P.start.z=0,P.end.copy(M),P.end.z=0;let o=P.closestPointToPointParameter(Ke,!0);P.at(o,Je);let l=u.lerp(j.z,M.z,o),f=l>=-1&&l<=1,p=Ke.distanceTo(Je)<R*.5;if(f&&p){P.start.fromBufferAttribute(s,t),P.end.fromBufferAttribute(c,t),P.start.applyMatrix4(a),P.end.applyMatrix4(a);let r=new b,i=new b;L.distanceSqToSegment(P.start,P.end,i,r),n.push({point:i,pointOnLine:r,distance:L.origin.distanceTo(i),object:e,face:null,faceIndex:t,uv:null,uv1:null})}}}var $e=class extends a{constructor(e=new Ve,t=new He({color:Math.random()*16777215})){super(e,t),this.isLineSegments2=!0,this.type=`LineSegments2`}computeLineDistances(){let e=this.geometry,n=e.attributes.instanceStart,r=e.attributes.instanceEnd,i=new Float32Array(2*n.count);for(let e=0,t=0,a=n.count;e<a;e++,t+=2)We.fromBufferAttribute(n,e),Ge.fromBufferAttribute(r,e),i[t]=t===0?0:i[t-1],i[t+1]=i[t]+We.distanceTo(Ge);let a=new p(i,2,1);return e.setAttribute(`instanceDistanceStart`,new t(a,1,0)),e.setAttribute(`instanceDistanceEnd`,new t(a,1,1)),this}raycast(e,t){let n=this.material.worldUnits,r=e.camera;if(r===null&&!n&&console.error(`LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.`),n===!1&&(this.material.resolution.x===0||this.material.resolution.y===0))return;let i=e.params.Line2===void 0?0:e.params.Line2.threshold||0;L=e.ray;let a=this.matrixWorld,o=this.geometry,s=this.material;R=s.linewidth+i,o.boundingSphere===null&&o.computeBoundingSphere(),F.copy(o.boundingSphere).applyMatrix4(a);let c;if(c=n?R*.5:Xe(r,Math.max(r.near,F.distanceToPoint(L.origin)),s.resolution),F.radius+=c,L.intersectsSphere(F)===!1)return;o.boundingBox===null&&o.computeBoundingBox(),Ye.copy(o.boundingBox).applyMatrix4(a);let l;l=n?R*.5:Xe(r,Math.max(r.near,Ye.distanceToPoint(L.origin)),s.resolution),Ye.expandByScalar(l),L.intersectsBox(Ye)!==!1&&(n?Ze(this,t):Qe(this,r,t))}onBeforeRender(e){let t=this.material.uniforms;t&&t.resolution&&(e.getViewport(Ue),this.material.uniforms.resolution.value.set(Ue.z,Ue.w))}},et=class extends Ve{constructor(){super(),this.isLineGeometry=!0,this.type=`LineGeometry`}setPositions(e){let t=e.length-3,n=new Float32Array(2*t);for(let r=0;r<t;r+=3)n[2*r]=e[r],n[2*r+1]=e[r+1],n[2*r+2]=e[r+2],n[2*r+3]=e[r+3],n[2*r+4]=e[r+4],n[2*r+5]=e[r+5];return super.setPositions(n),this}setColors(e){let t=e.length-3,n=new Float32Array(2*t);for(let r=0;r<t;r+=3)n[2*r]=e[r],n[2*r+1]=e[r+1],n[2*r+2]=e[r+2],n[2*r+3]=e[r+3],n[2*r+4]=e[r+4],n[2*r+5]=e[r+5];return super.setColors(n),this}setFromPoints(e){let t=e.length-1,n=new Float32Array(6*t);for(let r=0;r<t;r++)n[6*r]=e[r].x,n[6*r+1]=e[r].y,n[6*r+2]=e[r].z||0,n[6*r+3]=e[r+1].x,n[6*r+4]=e[r+1].y,n[6*r+5]=e[r+1].z||0;return super.setPositions(n),this}fromLine(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}},tt=class extends $e{constructor(e=new et,t=new He({color:Math.random()*16777215})){super(e,t),this.isLine2=!0,this.type=`Line2`}},z={logAge:[6,6.3,6.5,6.7,6.85,7,7.3,7.6,7.9,8.2,8.5,8.75,9,9.25,9.5,9.75,10,10.1],rgb:[[.10186,.18126,.35996],[.11133,.20052,.40177],[.13853,.24943,.49752],[.46189,.71448,1.1771],[.42002,.48986,.57987],[.12598,.16735,.25381],[.055991,.074717,.11643],[.047036,.06627,.10252],[.029831,.040518,.058979],[.018247,.025163,.036762],[.011327,.015666,.02225],[.0077734,.010207,.013216],[.0053155,.0063045,.0069605],[.0034134,.0036654,.0035168],[.0020896,.0021581,.0019324],[.0013431,.0013529,.001159],[83854e-8,81879e-8,66482e-8],[69825e-8,67241e-8,53352e-8]],v:[.17066,.18853,.2346,.68829,.48655,.16389,.073082,.064425,.039571,.024531,.015289,.010042,.006295,.0037111,.0021977,.0013833,84171e-8,69295e-8],nir:[[.0015934,.0045007,.010416],[.0013755,.0039885,.010118],[.001521,.0044822,.012001],[.011029,.030466,.071649],[.032846,.083356,.14385],[.036599,.085943,.098746],[.01107,.026445,.031925],[.0039519,.0098426,.014542],[.0023146,.005844,.0090727],[.0013472,.0034212,.0053494],[8156e-7,.002079,.0032711],[69384e-8,.0017518,.0026065],[55923e-8,.0014118,.0020716],[52585e-8,.0013126,.0017592],[35858e-8,89288e-8,.0011764],[24947e-8,6202e-7,80559e-8],[17589e-8,4359e-7,55216e-8],[15388e-8,38083e-8,47802e-8]],uv:[[1.601,4.0269,8.4135],[1.7974,4.5029,9.2683],[2.1827,5.3179,10.215],[2.3175,4.7912,8.1788],[1.0501,2.2807,4.3097],[.63453,1.3062,2.5887],[.26874,.51286,1.0099],[.14083,.25046,.45717],[.067259,.11355,.18899],[.030741,.04794,.067858],[.011622,.015708,.01638],[.0046755,.005024,.0016509],[.0017642,.0011516,32939e-9],[63715e-8,2173e-7,41407e-10],[25354e-8,48739e-9,29975e-10],[11584e-8,14111e-9,18129e-10],[43778e-9,33204e-10,16236e-10],[28627e-9,21263e-10,17565e-10]]},nt=(e,t)=>{let n=z.logAge;if(t<=n[0])return e[0];for(let r=1;r<n.length;r++)if(t<=n[r])return e[r-1]*(e[r]/e[r-1])**+((t-n[r-1])/(n[r]-n[r-1]));return e.at(-1)},rt=e=>nt(z.v,e),it=rt,B=[],V=(e,t,n,r)=>B.push({group:e,key:t,label:n,...r}),at=(e,t,n)=>V(`Wavelength`,e,t,{mode:`composite`,band:!0,...n});at(`composite`,`True colour`,{range:`4000-7000 Å`,av:1,avc:[.8,1,1.28],nuc:[1,1,.03],disk:1,want:{stars:[.9,.14],gas:[.985,.3]},together:!0,legend:[[`#9fb8ff`,`young stars`],[`#ffd29a`,`old stars`],[`#ff4f6a`,`Hα`],[`#4fb0ff`,`[O III]`]],note:`Starlight coloured by age, Hα from H II regions in red, AGN-ionised [O III] in blue, dimmed by dust.`,stars:`acc = vec4(ageColor(aAge) * pow(10.0, aM - 5.0) * youth(aAge), 0.0);`,gas:`float ha = pow(10.0, aHa - 38.0), o3 = pow(10.0, aO3 - 38.0);
        acc = vec4(vec3(1.0, 0.24, 0.34) * ha * 0.14 + vec3(0.25, 0.62, 1.0) * o3 * (aCls == 1.0 ? 1.1 : 0.12), 0.0) * (aCls == 1.0 ? abs(uLift) : step(0.0, uLift) * mix(0.3, 1.0, 1.0 / max(1.0, abs(uLift))));`}),at(`xray`,`X-ray`,{range:`0.3-8 keV`,av:.09,avc:[1.9,1,.35],nuc:[0,.5,.5],disk:2,want:{stars:[.997,.2],gas:[.93,.26]},legend:[[`#ff7a5c`,`3 million K`],[`#7fd0a8`,`10 million K`],[`#6f9bff`,`hotter`],[`#ffffff`,`binaries`]],note:`Gas heated above a million degrees by supernovae and the black hole's wind, with X-ray binaries as points.`,stars:`float b = hash(float(gl_VertexID) * 0.731); bool yg = aAge < 8.0; acc = vec4(vec3(0.8, 0.9, 1.0) * (b > (yg ? 0.985 : 0.9985) ? pow(10.0, aM - 5.0) * (yg ? 8.0 : 0.6) : 0.0), 0.0); aH = 0.004;`,gas:`float t = aT - 6.0; vec3 c = vec3(exp(-t * t * 5.0), exp(-(t - 0.75) * (t - 0.75) * 6.0), smoothstep(0.8, 1.6, t)) + 0.12;
        acc = vec4(aX > 26.0 ? c * pow(10.0, aX - 36.0) : vec3(0.0), 0.0); aH *= 1.3;`}),at(`radio`,`Radio`,{range:`21 cm to 1 mm`,av:0,avc:[0,0,0],nuc:[0,0,1],disk:0,want:{stars:[.98,.07],gas:[.92,.2]},legend:[[`#4fb7c9`,`atomic gas, 21 cm`],[`#f3a24f`,`molecular gas, CO`],[`#c8a2ff`,`jet and supernova remnants`]],note:`Cold gas in the 21 cm line and in CO, with synchrotron light from supernova remnants and the jet. Dust has no effect.`,stars:`acc = vec4(aAge > 6.5 && aAge < 7.6 ? vec3(0.72, 0.55, 1.0) * pow(10.0, aM - 5.0) : vec3(0.0), 0.0); aH = max(aH, 0.06);`,gas:`float mol = smoothstep(0.9, 1.7, aN), cold = 1.0 - smoothstep(3.9, 4.15, aT); acc = vec4(mix(vec3(0.16, 0.62, 0.72), vec3(1.0, 0.56, 0.18) * 1.5, mol) * cold * pow(10.0, aM - 4.0), 0.0);`});var ot=B.filter(e=>e.band),H=`Stellar populations`;V(H,`mstar`,`Stellar mass surface density`,{mode:`logsum`,unit:1e5,cmap:`magma`,label2:`log Σ⋆ [M☉ kpc⁻²]`,stars:`acc = vec4(pow(10.0, aM - 5.0), 0.0, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM}}),V(H,`age_l`,`Mean age, light-weighted`,{mode:`mean`,cmap:`viridis`,label2:`log age [yr]`,stars:`float L = pow(10.0, aM - 5.0) * lpm(aAge); acc = vec4(L, L * aAge, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM*it(e.aAge),v:e=>e.aAge}}),V(H,`age_m`,`Mean age, mass-weighted`,{mode:`mean`,cmap:`viridis`,label2:`log age [yr]`,stars:`float M = pow(10.0, aM - 5.0); acc = vec4(M, M * aAge, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM,v:e=>e.aAge}}),V(H,`z_l`,`Metallicity, light-weighted`,{mode:`mean`,cmap:`cividis`,label2:`log Z/Z☉`,stars:`float L = pow(10.0, aM - 5.0) * lpm(aAge); acc = vec4(L, L * aZ, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM*it(e.aAge),v:e=>e.aZ}}),V(H,`z_m`,`Metallicity, mass-weighted`,{mode:`mean`,cmap:`cividis`,label2:`log Z/Z☉`,stars:`float M = pow(10.0, aM - 5.0); acc = vec4(M, M * aZ, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM,v:e=>e.aZ}}),V(H,`sfr`,`Star formation (last 10 Myr)`,{mode:`logsum`,unit:1e5/1e7,cmap:`inferno`,label2:`log Σ_SFR [M☉ yr⁻¹ kpc⁻²]`,stars:`acc = vec4(aAge < 7.0 ? pow(10.0, aM - 5.0) : 0.0, 0.0, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>e.aAge<7?10**e.aM/1e7:0}}),V(H,`young`,`Young light fraction (< 100 Myr)`,{mode:`mean`,cmap:`inferno`,range:[0,1],label2:`L(< 100 Myr) / L`,stars:`float L = pow(10.0, aM - 5.0) * lpm(aAge); acc = vec4(L, aAge < 8.0 ? L : 0.0, 0.0, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM*it(e.aAge),v:e=>+(e.aAge<8)}}),V(H,`vstar`,`Stellar velocity`,{mode:`mean`,mul:1e3,cmap:`velocity`,symmetric:!0,label2:`v_los [km s⁻¹]`,stars:`float L = pow(10.0, aM - 5.0) * lpm(aAge); acc = vec4(L, L * vlos, L * vlos * vlos, 0.0);`,js:{cloud:`stars`,w:e=>10**e.aM*it(e.aAge),v:e=>e.vlos*1e3,range:[-280,280]}}),V(H,`sigstar`,`Stellar velocity dispersion`,{mode:`sigma`,cmap:`plasma`,label2:`σ⋆ [km s⁻¹]`,range:[20,200],stars:`float L = pow(10.0, aM - 5.0) * lpm(aAge); acc = vec4(L, L * vlos, L * vlos * vlos, 0.0);`});var U=`Ionised gas`,W=(e,t,n,r)=>V(U,`f_${e}`,`${t} flux`,{mode:`logsum`,unit:1e38,cmap:r,label2:`log Σ(${t}) [erg s⁻¹ kpc⁻²]`,gas:`acc = vec4(pow(10.0, ${n} - 38.0), 0.0, 0.0, 0.0);`,js:{cloud:`gas`,w:e=>10**e[n]}});W(`ha`,`Hα`,`aHa`,`magma`),W(`hb`,`Hβ`,`aHb`,`magma`),W(`o3`,`[O III] λ5007`,`aO3`,`magma`),W(`n2`,`[N II] λ6583`,`aN2`,`magma`),W(`s2`,`[S II] λλ6716,31`,`aS2`,`magma`),W(`o1`,`[O I] λ6300`,`aO1`,`magma`),V(U,`v_ha`,`Hα velocity`,{mode:`mean`,mul:1e3,cmap:`velocity`,symmetric:!0,label2:`v_los [km s⁻¹]`,gas:`float w = pow(10.0, aHa - 38.0); float s = aSig / 1000.0; acc = vec4(w, w * vlos, w * (vlos * vlos + s * s), 0.0);`,js:{cloud:`gas`,w:e=>10**e.aHa,v:e=>e.vlos*1e3,range:[-300,300]}}),V(U,`s_ha`,`Hα velocity dispersion`,{mode:`sigma`,cmap:`plasma`,label2:`σ(Hα) [km s⁻¹]`,range:[15,260],gas:`float w = pow(10.0, aHa - 38.0); float s = aSig / 1000.0; acc = vec4(w, w * vlos, w * (vlos * vlos + s * s), 0.0);`}),V(U,`v_o3`,`[O III] velocity`,{mode:`mean`,mul:1e3,cmap:`velocity`,symmetric:!0,label2:`v_los [km s⁻¹]`,gas:`float w = pow(10.0, aO3 - 38.0); float s = aSig / 1000.0; acc = vec4(w, w * vlos, w * (vlos * vlos + s * s), 0.0);`,js:{cloud:`gas`,w:e=>10**e.aO3,v:e=>e.vlos*1e3,range:[-600,600]}}),V(U,`s_o3`,`[O III] velocity dispersion`,{mode:`sigma`,cmap:`plasma`,label2:`σ([O III]) [km s⁻¹]`,range:[15,400],gas:`float w = pow(10.0, aO3 - 38.0); float s = aSig / 1000.0; acc = vec4(w, w * vlos, w * (vlos * vlos + s * s), 0.0);`}),V(U,`ew_ha`,`Hα equivalent width`,{mode:`ewlog`,cmap:`viridis`,label2:`log EW(Hα) [Å]`,range:[-.5,2.8],stars:`acc = vec4(0.0, pow(10.0, aM - 5.0) * lpm(aAge) * 0.9e-1, 0.0, 0.0);`,gas:`acc = vec4(pow(10.0, aHa - 38.0), 0.0, 0.0, 0.0);`}),V(U,`mgas`,`Gas mass surface density`,{mode:`logsum`,unit:1e4,cmap:`cividis`,label2:`log Σ_gas [M☉ kpc⁻²]`,gas:`acc = vec4(pow(10.0, aM - 4.0), 0.0, 0.0, 0.0);`,js:{cloud:`gas`,w:e=>10**e.aM}}),V(U,`oh`,`Gas metallicity (Hα-weighted)`,{mode:`mean`,add:8.69,cmap:`cividis`,label2:`12 + log O/H`,gas:`float w = pow(10.0, aHa - 38.0); acc = vec4(w, w * aZ, 0.0, 0.0);`,js:{cloud:`gas`,w:e=>10**e.aHa,v:e=>e.aZ+8.69}}),V(U,`av`,`Dust extinction A_V (full column)`,{mode:`logsum`,unit:67e-5,cmap:`cividis`,linear:!0,label2:`A_V [mag]`,range:[0,2.5],gas:`acc = vec4(pow(10.0, aM - 4.0) * pow(10.0, aZ), 0.0, 0.0, 0.0);`}),V(U,`ne`,`Electron density ([S II]-weighted)`,{mode:`mean`,cmap:`plasma`,label2:`log n_e [cm⁻³]`,range:[1.2,3.4],gas:`float w = pow(10.0, aS2 - 38.0); acc = vec4(w, w * aNe, 0.0, 0.0);`});var G=`Diagnostics`;V(G,`r_o3hb`,`log [O III] / Hβ`,{mode:`ratio`,cmap:`coolwarm`,range:[-.8,1.2],label2:`log [O III]/Hβ`,gas:`acc = vec4(pow(10.0, aHb - 38.0), pow(10.0, aO3 - 38.0), 0.0, 0.0);`}),V(G,`r_n2ha`,`log [N II] / Hα`,{mode:`ratio`,cmap:`coolwarm`,range:[-1.4,.2],label2:`log [N II]/Hα`,gas:`acc = vec4(pow(10.0, aHa - 38.0), pow(10.0, aN2 - 38.0), 0.0, 0.0);`}),V(G,`r_s2ha`,`log [S II] / Hα`,{mode:`ratio`,cmap:`coolwarm`,range:[-1.2,0],label2:`log [S II]/Hα`,gas:`acc = vec4(pow(10.0, aHa - 38.0), pow(10.0, aS2 - 38.0), 0.0, 0.0);`}),V(G,`bpt`,`BPT classification`,{mode:`bpt`,classes:[`Star-forming`,`Composite`,`Seyfert`,`LINER`],gas:`acc = vec4(pow(10.0, aHa - 38.0), pow(10.0, aHb - 38.0), pow(10.0, aO3 - 38.0), pow(10.0, aN2 - 38.0));`}),V(G,`source`,`Ionising source`,{mode:`mix`,classes:[`H II regions`,`AGN`,`Diffuse gas`],gas:`float w = pow(10.0, aHa - 38.0);
        acc = vec4(aCls < 0.5 ? w : 0.0, (aCls > 0.5 && aCls < 1.5) ? w : 0.0, aCls > 1.5 ? w : 0.0, 0.0);`});var st=B,K=Object.fromEntries(B.map(e=>[e.key,e]));[...new Set(B.map(e=>e.group))];var ct=[`#8fb6ff`,`#7fd0a8`,`#ff6a3d`,`#ffd166`],lt=[`#8fb6ff`,`#ff6a3d`,`#c8a2ff`],ut={viridis:[`#440154`,`#482878`,`#3e4a89`,`#31688e`,`#26828e`,`#1f9e89`,`#35b779`,`#6ece58`,`#b5de2b`,`#fde725`],magma:[`#000004`,`#140e36`,`#3b0f70`,`#641a80`,`#8c2981`,`#b73779`,`#de4968`,`#f7705c`,`#fe9f6d`,`#fecf92`,`#fcfdbf`],inferno:[`#000004`,`#160b39`,`#420a68`,`#6a176e`,`#932667`,`#bc3754`,`#dd513a`,`#f37819`,`#fca50a`,`#f6d746`,`#fcffa4`],plasma:[`#0d0887`,`#46039f`,`#7201a8`,`#9c179e`,`#bd3786`,`#d8576b`,`#ed7953`,`#fb9f3a`,`#fdca26`,`#f0f921`],cividis:[`#00224e`,`#123570`,`#3b496c`,`#575d6d`,`#707173`,`#8a8779`,`#a69d75`,`#c4b56c`,`#e4cf5b`,`#fee838`],velocity:[`#2a5bd7`,`#3f86e8`,`#73b1f2`,`#a9d3f5`,`#1a1d26`,`#f6c3a6`,`#f1906c`,`#de5a3c`,`#b52a1c`],coolwarm:[`#3b4cc0`,`#6a8bef`,`#9abbff`,`#c9d7ef`,`#edd1c2`,`#f7a789`,`#e26952`,`#b40426`]},dt=e=>[parseInt(e.slice(1,3),16),parseInt(e.slice(3,5),16),parseInt(e.slice(5,7),16)];function ft(e){let t=e.map(dt),n=new Uint8ClampedArray(768);for(let e=0;e<256;e++){let r=e/255*(t.length-1),i=Math.min(t.length-2,Math.floor(r)),a=r-i;for(let r=0;r<3;r++)n[e*3+r]=t[i][r]*(1-a)+t[i+1][r]*a}return n}var pt=Object.fromEntries(Object.entries(ut).map(([e,t])=>[e,ft(t)]));Object.keys(ut);function mt(e,t=`to right`){return`linear-gradient(${t}, ${ut[e].join(`, `)})`}[`#ffd166`,`#f39b4a`,`#e4483a`,`#5b8cff`,`#8a5a3c`,`#7fd0a8`,`#c8a2ff`].map(dt);var ht=(e,t,n)=>{if(e<=t[0])return n[0];for(let r=1;r<t.length;r++)if(e<=t[r])return n[r-1]+(n[r]-n[r-1])*(e-t[r-1])/(t[r]-t[r-1]);return n.at(-1)},gt=[[-4.2,-3.5,-2.8,-2,-1,0],[-.4,.35,.95,1.12,.9,0]],_t=[[-4,-3,-2,-1],[0,-.02,-.12,-.7]],vt=[[-4,-3,-2,-1],[.02,-.2,-.42,-1.2]],yt=[[-4,-3,-2,-1],[-.45,-.8,-1.15,-2]],bt=(e,t)=>-Math.log10(1+10**(e-t));function xt(e,t,n,r,i){let a=e-(r===1?.491:.456),o=Math.min(6,Math.max(.5,i));if(r===0){let n=Math.min(-.35,Math.max(-2.4,(t-.21)/.57));return{hb:a,n2:e+n,o3:a+(.04-t)/.32+n,s2:e+Math.log10(.18+.1*Math.min(1,Math.max(0,-t))),o1:e-1.7,ne:o,sig:20}}return r===1?{hb:a,o3:a+ht(n,...gt)+bt(i,5.8),n2:e+ht(n,..._t)+.6*t+bt(i,4.9),s2:e+ht(n,...vt)+bt(i,3.5),o1:e+ht(n,...yt)+bt(i,6.2),ne:o,sig:38}:{hb:a,o3:a+.1,n2:e-.19,s2:e-.22,o1:e-1.05,ne:o,sig:30}}var q=e=>e.toFixed(3),St=(e,[t,n])=>`float ${e}(float x) { ${t.slice(1).map((e,r)=>`if (x < ${q(e)}) return mix(${q(n[r])}, ${q(n[r+1])}, clamp((x - (${q(t[r])})) / ${q(e-t[r])}, 0.0, 1.0));`).join(` `)} return ${q(n.at(-1))}; }`,Ct=`
${St(`lO3`,gt)} ${St(`lN2`,_t)} ${St(`lS2`,vt)} ${St(`lO1`,yt)}
float quench(float n, float c) { return -log(1.0 + pow(10.0, n - c)) / 2.302585; }
float aHa, aHb, aO3, aN2, aS2, aO1, aCls, aNe, aM, aZ, aSig, aH, aT, aX, aN, aU;
void gasLines() {
  aHb = aHa - (aCls == 1.0 ? 0.491 : 0.456); aNe = clamp(aN, 0.5, 6.0);
  if (aCls == 0.0) { float n2 = clamp((aZ - 0.21) / 0.57, -2.4, -0.35); aN2 = aHa + n2; aO3 = aHb + (0.04 - aZ) / 0.32 + n2; aS2 = aHa + log(0.18 + 0.1 * clamp(-aZ, 0.0, 1.0)) / 2.302585; aO1 = aHa - 1.7; aSig = 20.0; }
  else if (aCls == 1.0) { aO3 = aHb + lO3(aU) + quench(aN, 5.8); aN2 = aHa + lN2(aU) + 0.6 * aZ + quench(aN, 4.9); aS2 = aHa + lS2(aU) + quench(aN, 3.5); aO1 = aHa + lO1(aU) + quench(aN, 6.2); aSig = 38.0; }
  else { aO3 = aHb + 0.1; aN2 = aHa - 0.19; aS2 = aHa - 0.22; aO1 = aHa - 1.05; aSig = 30.0; }
}`,wt=`
uniform vec4 uTilt; // z of the camera's right, up and forward directions, and its height, for the crossing point
uniform vec2 uDep;  // distance to the centre of view; 1 to follow the plane, 0 close to the nucleus, where the disk is warped
vec4 layers(vec2 s) { // depth of the finest layers, their spacing, and the reach in front and behind
  float rz = uTilt.z + s.x * uTilt.x + s.y * uTilt.y, D = uDep.x; rz = (rz < 0.0 ? -1.0 : 1.0) * max(abs(rz), 1e-4);
  float w = -uTilt.w / rz; w = mix(D, w > 0.0 ? clamp(w, max(D - 14.0, 0.1 * D), D + 14.0) : D, uDep.y);
  float a = mix(0.15 * D, clamp(0.09 / abs(rz), 0.004 * D, 0.15 * D), uDep.y);
  return vec4(w, a, asinh(min(w, 28.0) / a), asinh(28.0 / a));
}`,Tt=`${wt}
float depthOf(vec4 L, float u) { return u < 0.5 ? L.x - L.y * sinh(L.z * (1.0 - 2.0 * u)) : L.x + L.y * sinh(L.w * (2.0 * u - 1.0)); }`,Et=`${wt}
uniform sampler2D uDV; uniform vec2 uDSize; uniform vec3 uAv;
float layer(vec2 s, float k) {
  if (k < 0.5) return 0.0;
  float i = k - 1.0, t = floor(i / 4.0), c = i - 4.0 * t; vec4 v = textureLod(uDV, (s + vec2(mod(t, 3.0), floor(t / 3.0))) / vec2(3.0, 2.0), 0.0);
  return c < 0.5 ? v.r : c < 1.5 ? v.g : c < 2.5 ? v.b : v.a;
}
float avSeen(vec4 clip) {
  vec2 n = clip.xy / clip.w, s = clamp(n * 0.5 + 0.5, 0.5 / uDSize, 1.0 - 0.5 / uDSize); vec4 L = layers(n); float x = clip.w - L.x;
  float k = 24.0 * clamp(x < 0.0 ? 0.5 * (1.0 - asinh(-x / L.y) / L.z) : 0.5 * (1.0 + asinh(x / L.y) / L.w), 0.0, 0.9999), i = floor(k);
  return mix(layer(s, i), layer(s, i + 1.0), k - i);
}`,Dt=299792.458,Ot=29979245800,kt=662607015e-35,At=1380649e-22,jt=1200,Mt=9800,Nt=100/Dt,Pt=Math.floor(Math.log(Mt/jt)/Nt)+1,Ft=new Float64Array(Pt);for(let e=0;e<Pt;e++)Ft[e]=jt*Math.exp(e*Nt);var It=kt*Ot/At*1e8;function Lt(e,t){let n=It/(e*t);if(n>700)return 0;let r=e*1e-8;return 2*kt*Ot*Ot/r**5/Math.expm1(n)*1e-8}var Rt=e=>e.toExponential(6),J=z.logAge.length,zt=[6400,5450,4500].map(e=>Lt(e,5800)/Lt(5450,5800)),Bt=`const float LA[${J}] = float[${J}](${z.logAge.map(Rt)});
const vec4 LL[${J}] = vec4[${J}](${z.v.map((e,t)=>`vec4(${z.rgb[t].map((e,t)=>Rt(Math.log(e/zt[t])))}, ${Rt(Math.log(e))})`)});`,Vt=(e,t,{dust:n=!1,torus:r=!1}={})=>`
uniform vec3 uFwd;
uniform float uProj, uSize, uGain;
in vec4 pos4, v4, a0;
${t===`gas`?`in vec4 a1;`:``}
uniform vec4 uLo0, uHi0, uLo1, uHi1; uniform float uVmax, uWeight, uGrow, uLift;
out vec4 vAcc;
${Bt}
vec4 lightOf(float a) { // r, g, b, V light per solar mass, 1e32 erg/s/A
  int k = 0;
  for (int i = 1; i < ${J-1}; i++) if (a > LA[i]) k = i;
  return exp(mix(LL[k], LL[k + 1], clamp((a - LA[k]) / (LA[k + 1] - LA[k]), 0.0, 1.0)));
}
float lpm(float a) { return lightOf(a).a; }
${n?Et:``}
${t===`gas`?Ct:``}
float youth(float a) { return pow(max(pow(10.0, a - 6.0), 0.3) / 3.0, -0.75); } // light per mass, fading with age
vec3 ageColor(float a) {
  float t = clamp((a - 6.4) / 3.7, 0.0, 1.0);
  vec3 c0 = vec3(0.50, 0.66, 1.00), c1 = vec3(0.86, 0.90, 1.00), c2 = vec3(1.00, 0.88, 0.72), c3 = vec3(1.00, 0.70, 0.45);
  return t < 0.33 ? mix(c0, c1, t / 0.33) : t < 0.66 ? mix(c1, c2, (t - 0.33) / 0.33) : mix(c2, c3, (t - 0.66) / 0.34);
}
// dust is patchy below the resolved scale and scatters light back, so thick columns never go fully dark
float softDust(float a) { return 4.0 * (1.0 - exp(-a / 4.0)); }
float hash(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void main() {
  vec3 pos = pos4.xyz, vel = v4.xyz * abs(v4.xyz) * uVmax, vv = vel; vec4 b0 = mix(uLo0, uHi0, a0);
  ${t===`stars`?`float aAge = b0.x, aZ = b0.y, aM = b0.z, aH = pow(10.0, pos4.w);`:`vec4 b1 = mix(uLo1, uHi1, a1); aM = b0.x; aZ = b0.y; aHa = b0.z; aU = b0.w; aCls = floor(b1.x + 0.5); aN = b1.y; aT = b1.z; aX = b1.w; aH = pow(10.0, pos4.w); gasLines();`}
  float vlos = dot(vv, uFwd) / 1000.0;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0), clip = projectionMatrix * mv;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vAcc = vec4(0.0);
  if (clip.w <= 0.0 || any(greaterThan(abs(clip.xy), vec2(clip.w * 1.12)))) return; // outside the picture: skip the costly part
  vec4 acc = vec4(0.0);
  ${e}
  float raw = 2.0 * aH * uSize * uGrow * uProj / max(-mv.z, 1e-6), px = clamp(raw, 1.25, 160.0);
  // big soft particles overlap heavily: draw a fair share of them, each proportionally brighter
  float keep = clamp(2500.0 / (px * px), 0.05, 1.0), rn = hash(float(gl_VertexID) + 0.5);
  bool cull = rn > keep || dot(acc, acc) == 0.0;
  acc *= uWeight / keep;
  ${t===`gas`&&r?`acc.rgb *= smoothstep(3.0e-4, 1.1e-3, length(pos)); // the model of the torus takes over`:``}
  gl_PointSize = px;
  ${n?`if (!cull && uAv.y > 0.0) acc.rgb *= exp(-0.921 * softDust(avSeen(clip)) * uAv);`:``}
  float sp = max(px, raw); vAcc = acc * uGain / (0.19 * sp * sp); // a particle too large to draw whole keeps its surface brightness
  if (!cull) gl_Position = clip;
}`,Ht=`
in vec4 vAcc;
out vec4 outColor;
void main() {
  vec2 d = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(d, d);
  if (r2 > 1.0) discard;
  outColor = vAcc * exp(-4.0 * r2);
}`,Ut=`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,Wt=`
uniform sampler2D uTex; uniform vec2 uPx; uniform float uPxArea;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 4; i++) s += texture(uTex, vUv + uPx * vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0)).rgb;
  s /= 4.0 * uPxArea;
  float l = dot(s, vec3(0.3, 0.5, 0.2));
  outColor = vec4(s * min(1.0, 3.0 / max(l, 1e-5)) * smoothstep(0.7, 2.4, l), 1.0);
}`,Gt=`
uniform sampler2D uTex; uniform vec2 uPx;
in vec2 vUv; out vec4 outColor;
void main() {
  vec3 s = texture(uTex, vUv).rgb * 0.1964;
  s += (texture(uTex, vUv + uPx * 1.41).rgb + texture(uTex, vUv - uPx * 1.41).rgb) * 0.2969;
  s += (texture(uTex, vUv + uPx * 3.29).rgb + texture(uTex, vUv - uPx * 3.29).rgb) * 0.0945;
  s += (texture(uTex, vUv + uPx * 5.18).rgb + texture(uTex, vUv - uPx * 5.18).rgb) * 0.0104;
  outColor = vec4(s, 1.0);
}`,Kt=`
uniform sampler2D uAcc, uLut, uBloom;
uniform int uMode;
uniform float uPxArea, uUnit, uLo, uHi, uMask, uMul, uAdd, uLinear, uSat;
uniform vec3 uC0, uC1, uC2, uC3;
in vec2 vUv;
out vec4 outColor;
vec3 lut(float t) { return texture(uLut, vec2(clamp(t, 0.0, 1.0) * 0.996 + 0.002, 0.5)).rgb; }
float l10(float x) { return log(max(x, 1e-30)) / 2.302585; }
void main() {
  vec4 a = texture(uAcc, vUv);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float wl = l10((uMode == 6 ? a.r + a.g + a.b : a.r) / uPxArea);
  float m = smoothstep(uMask - 0.25, uMask + 0.55, wl);
  if (uMode == 0) {
    vec3 sb = a.rgb / uPxArea + texture(uBloom, vUv).rgb * 0.22;
    float lum = max(dot(sb, vec3(0.3, 0.5, 0.2)), 1e-6);
    float mapped = log(1.0 + 9.0 * lum) / log(10.0);
    col = mapped * pow(max(sb / lum, 1e-3), vec3(uSat));
    col = mix(col, vec3(mapped), smoothstep(0.75, 1.3, mapped) * 0.5);
    col = pow(clamp(col, 0.0, 1.0), vec3(0.85));
    alpha = clamp(max(col.r, max(col.g, col.b)) * 1.4, 0.0, 1.0);
  } else if (uMode == 1) {
    float v = uLinear > 0.5 ? a.r * uUnit / uPxArea : l10(a.r) + l10(uUnit) - l10(uPxArea);
    float t = (v - uLo) / (uHi - uLo);
    col = lut(t);
    alpha = uLinear > 0.5 ? smoothstep(0.0, 0.08, t) : smoothstep(-0.12, 0.08, t);
  } else if (uMode == 2 || uMode == 3 || uMode == 4 || uMode == 7) {
    float v;
    if (uMode == 2) v = a.g / max(a.r, 1e-30) * uMul + uAdd;
    else if (uMode == 3) { float mu = a.g / max(a.r, 1e-30); v = sqrt(max(a.b / max(a.r, 1e-30) - mu * mu, 0.0)) * 1000.0; }
    else if (uMode == 4) v = l10(a.g / max(a.r, 1e-30));
    else v = l10(a.r / max(a.g, 1e-30));
    col = lut((v - uLo) / (uHi - uLo));
    alpha = m;
  } else if (uMode == 5) {
    float n2 = l10(a.a / max(a.r, 1e-30)), o3 = l10(a.b / max(a.g, 1e-30));
    float ka = n2 < 0.05 ? 0.61 / (n2 - 0.05) + 1.3 : -99.0;
    float ke = n2 < 0.47 ? 0.61 / (n2 - 0.47) + 1.19 : -99.0;
    col = o3 < ka ? uC0 : o3 < ke ? uC1 : o3 > 1.05 * n2 + 0.45 ? uC2 : uC3;
    alpha = m;
  } else if (uMode == 6) {
    float s = a.r + a.g + a.b;
    col = (uC0 * a.r + uC1 * a.g + uC2 * a.b) / max(s, 1e-30);
    float b = smoothstep(uMask - 0.2, uMask + 2.2, l10(s / uPxArea));
    col *= 0.35 + 0.65 * b;
    alpha = m;
  }
  outColor = vec4(col * alpha, alpha);
}`,qt={composite:0,logsum:1,mean:2,sigma:3,ratio:4,bpt:5,mix:6,ewlog:7},Jt=`
uniform sampler2D uA, uB; uniform float uT;
in vec2 vUv; out vec4 outColor;
void main() { outColor = uT > 0.0 ? mix(texture(uA, vUv), texture(uB, vUv), uT) : texture(uA, vUv); }`;function Yt(e){return e.meta.dust.map(t=>{let[n,r,i]=t.size,a=new de(new Uint8Array(e.buf,t.offset,n*r*i),n,r,i);return a.format=_,a.type=he,a.minFilter=a.magFilter=c,a.unpackAlignment=1,a.needsUpdate=!0,a})}var Xt=(e,t)=>Object.fromEntries([...t.map((e,t)=>[`uDustT${t}`,{value:e}]),[`uDH`,{value:e.meta.dust.map(e=>new b(...e.half))}]]),Zt=e=>`
${Array.from({length:e},(e,t)=>`uniform highp sampler3D uDustT${t};`).join(`
`)}
uniform vec3 uDH[${e}];
uniform vec3 uCam, uAv;
float dustIn(float v) { return v < 0.004 ? 0.0 : exp2(v * 33.219 - 6.644); }
float dustAt(vec3 q) { // from the finest map that covers q, faded into the next one towards a rounded edge so no box shows
  float a = 0.0, left = 1.0, w, l = length(q);
  ${Array.from({length:e},(t,n)=>e-1-n).map(e=>e?`if (left > 0.0 && l < uDH[${e}].x) { w = left * (1.0 - smoothstep(0.55, 0.95, l / uDH[${e}].x)); a += w * dustIn(textureLod(uDustT${e}, q / uDH[${e}] * 0.5 + 0.5, 0.0).r); left -= w; }`:`if (left > 0.0 && all(lessThan(abs(q), uDH[0]))) a += left * dustIn(textureLod(uDustT0, q / uDH[0] * 0.5 + 0.5, 0.0).r);`).join(`
  `)}
  return a * smoothstep(8.0e-4, 1.8e-3, l); // the torus takes over closer in
}
float avTo(vec3 p, float jitter) {
  vec3 d = uCam - p; float L = length(d); d /= L;
  vec3 inv = 1.0 / (d + vec3(1e-9)), ta = (-uDH[0] - p) * inv, tb = (uDH[0] - p) * inv, lo = min(ta, tb), hi = max(ta, tb);
  float t0 = max(max(lo.x, max(lo.y, lo.z)), 0.0), t1 = min(min(hi.x, min(hi.y, hi.z)), L), T = t1 - t0;
  if (T <= 0.0) return 0.0;
  float q = T / (float(DSTEPS) * max(0.12 * length(p + d * t0), 1e-9)), g = 1.0 + max(q, 0.02) * 1.5 * log(1.0 + max(q, 0.02)), s = 0.0, a = 0.0, lg = log(g);
  for (int i = 1; i <= DSTEPS; i++) {
    float b = T * (exp(lg * float(i) / float(DSTEPS)) - 1.0) / (g - 1.0);
    s += dustAt(p + d * (t0 + mix(a, b, jitter))) * (b - a); a = b;
  }
  return s;
}`,Qt=e=>`
#define DSTEPS 1
${Zt(e)}
${Tt}
uniform vec3 uRight, uUp, uF; uniform float uSub;
in vec2 vUv; out vec4 outColor;
void main() {
  vec2 g = vUv * vec2(3.0, 2.0); float tile = floor(g.x) + 3.0 * floor(g.y); vec2 s = fract(g) * 2.0 - 1.0;
  vec3 ray = uF + s.x * uRight + s.y * uUp; float l = length(ray), sum = 0.0, prev = 0.0, w; int last = int(tile) * 4 + 4, sub = int(uSub);
  vec4 L = layers(s); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int k = 0; k < last; k++) {
    for (int i = 0; i < sub; i++) {
      w = depthOf(L, (float(k) + float(i + 1) / uSub) / 24.0);
      if (w > 0.0) sum += dustAt(uCam + ray * mix(max(prev, 0.0), w, j)) * (w - max(prev, 0.0)) * l;
      prev = w;
    }
    int c = k - last + 4; if (c == 0) outColor.r = sum; else if (c == 1) outColor.g = sum; else if (c == 2) outColor.b = sum; else if (c == 3) outColor.a = sum;
  }
}`,$t=class{constructor(e,t){let n=(e,t)=>new x(e*3,t*2,{type:f,format:g,depthBuffer:!1,minFilter:c,magFilter:c});this.low=n(112,64),this.high=n(288,162),this.shared={uDV:{value:this.low.texture},uDSize:{value:new y(112,64)},uDep:{value:new y},uTilt:{value:new w}},this.mat=new D({glslVersion:v,vertexShader:Ut,fragmentShader:Qt(t.length),depthTest:!1,depthWrite:!1,blending:0,uniforms:{...Xt(e,t),uDep:this.shared.uDep,uTilt:this.shared.uTilt,uCam:{value:new b},uAv:{value:new b},uRight:{value:new b},uUp:{value:new b},uF:{value:new b},uSub:{value:2}}}),this.scene=new re,this.scene.add(new a(new r(2,2),this.mat)),this.cam=new i(-1,1,1,-1,0,1),this.key=``}update(e,t,n,r){let i=[...t.position.toArray(),...t.quaternion.toArray(),t.aspect,t.fov].join();if(i===this.key&&(this.fine||!r))return;this.key=i,this.fine=r;let a=this.mat.uniforms,o=Math.tan(t.fov/2*Math.PI/180),s=t.matrixWorld.elements,c=r?this.high:this.low;a.uCam.value.copy(t.position),a.uRight.value.set(s[0],s[1],s[2]).multiplyScalar(o*t.aspect),a.uUp.value.set(s[4],s[5],s[6]).multiplyScalar(o),a.uF.value.set(-s[8],-s[9],-s[10]),a.uSub.value=r?4:2,a.uDep.value.set(n,Math.min(1,Math.max(0,Math.log(n/.03)/Math.log(10)))),a.uTilt.value.set(a.uRight.value.z,a.uUp.value.z,a.uF.value.z,t.position.z),e.setRenderTarget(c),e.render(this.scene,this.cam),e.setRenderTarget(null),this.shared.uDV.value=c.texture,this.shared.uDSize.value.set(c.width/3,c.height/2)}},en=[`pos4`,`v4`];function tn(e,t,n){let r=new me,i=(e,r,...i)=>new r(e.subarray(t*4,n*4),4,...i);return r.setAttribute(en[0],i(e.pos,te)),r.setAttribute(en[1],i(e.vel,S,!0)),e.a.forEach((e,t)=>r.setAttribute(`a${t}`,i(e,S,!0))),r}var nn=class{constructor(e){Object.assign(this,{stage:e,j:0,K:1,ready:!1,calm:0,cut:!0,hist:null}),this.mix=new D({glslVersion:v,vertexShader:Ut,fragmentShader:Jt,depthTest:!1,depthWrite:!1,blending:0,uniforms:{uA:{value:null},uB:{value:null},uT:{value:0}}})}resize(t){this.hist?.forEach(e=>e.dispose());let n=this.stage.renderer.getContext(),r=n.getExtension(`EXT_color_buffer_float`)&&n.getExtension(`EXT_float_blend`);this.hist=[0,1,2].map(()=>new x(t.width,t.height,{type:r?ve:f,format:g,depthBuffer:!1,minFilter:e,magFilter:e})),this.j=0,this.cut=!0}get clouds(){return[this.stage.stars,this.stage.gas,this.stage.clusters]}loaded(){return Math.max(1,Math.min(...[`stars`,`gas`].map(e=>Math.floor(this.stage[e].userData.count/this.stage[e].userData.total*24+1e-6))))}use(e,t,n){let r=this.stage;for(let i of[`stars`,`gas`]){let a=r[i],o=a.userData,s=r.gal[i],c=e=>Math.floor(o.total*e/24),l=o.chunks||=[a.geometry];a.geometry=l[e]||=tn(s,c(e),c(e+1)),a.geometry.setDrawRange(0,Math.max(1,Math.floor((c(e+1)-c(e))*t))),o.weight=24/n,o.grow=o.weight**.36}}share(e,t=this.stage.camera){let n=this.stage,r=Math.max(.1,Math.min(this.loaded(),e*24)),i=n.clusters.userData,a=Math.min(1,4*r/24+.1),o=n.clusters.visible;n.clusters.geometry.setDrawRange(0,Math.floor(i.count*a)),i.weight=1/a,i.grow=i.weight**.36;for(let e=0;e<r;e++)this.use(e,Math.min(1,r-e),r),n.clusters.visible=o&&!e,n.renderer.render(n.accScene,t);n.clusters.visible=o}paint(e,t){let n=this.stage,r=n.renderer,i=this.hist,a=[n.nucleus.points,n.disk.mesh,n.torus.mesh],o=a.map(e=>e.visible),s=this.clouds,c=s.map(e=>e.visible),l=this.cut||n.moving;if(this.cut=!1,r.setClearColor(0,0),(l||!this.j)&&n.dustView.update(r,n.camera,t,!l),a.forEach(e=>{e.visible=!1}),l)r.setRenderTarget(i[0]),r.clear(),this.share(n.keep),this.j=0,this.ready=!1,this.calm=0;else{this.j||(this.of=this.loaded(),this.per=Math.max(1,Math.min(this.of,Math.round(n.keep*24))),this.K=Math.ceil(this.of/this.per),r.setRenderTarget(i[2]),r.clear()),r.setRenderTarget(i[2]);let e=n.clusters,t=e.visible;e.geometry.setDrawRange(0,e.userData.count),e.userData.weight=e.userData.grow=1;for(let i=this.j*this.per;i<Math.min(this.of,(this.j+1)*this.per);i++)this.use(i,1,this.of),e.visible=t&&!i,r.render(n.accScene,n.camera);e.visible=t,++this.j>=this.K&&(this.hist=this.ready?[i[1],i[2],i[0]]:[i[0],i[2],i[1]],this.ready=!0,this.j=0,this.calm++)}let u=this.mix.uniforms,d=n.quad.material;u.uA.value=this.hist[0].texture,u.uB.value=this.hist[1].texture,u.uT.value=this.ready?(this.j+1)/this.K:0,n.quad.material=this.mix,r.setRenderTarget(e),r.clear(),r.render(n.quadScene,n.quadCam),n.quad.material=d,a.forEach((e,t)=>{e.visible=o[t]}),s.forEach(e=>{e.visible=!1}),o.some(Boolean)&&r.render(n.accScene,n.camera),s.forEach((e,t)=>{e.visible=c[t]})}},rn=[9e3,9e3],an=.0173,on=430091;function sn(e){return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}var cn=e=>`
#define DSTEPS 16
${Zt(e)}
uniform float uProj, uGain, uB, uJ;
in vec4 orb;   // orbit normal (or direction), radius [pc]
in vec4 inf;   // phase, kind, seed, size [pc]
out vec4 vAcc;
void main() {
  float r = orb.w, sz = inf.w, sd = inf.z, k = inf.y; vec3 p, v = vec3(0.0), col;
  if (k < 0.5) {
    float ph = inf.x; vec3 e1 = normalize(cross(orb.xyz, vec3(0.31, 0.52, 0.79))), e2 = cross(orb.xyz, e1);
    p = r * (cos(ph) * e1 + sin(ph) * e2); v = sqrt(${on.toFixed(1)} / r) * (cos(ph) * e2 - sin(ph) * e1);
    float s = clamp(dot(v, normalize(uCam * 1000.0 - p)) / 5200.0, -1.0, 1.0);
    col = uB * mix(vec3(1.0, 0.75, 0.82), s > 0.0 ? vec3(0.28, 0.55, 1.0) : vec3(1.0, 0.24, 0.14), smoothstep(0.0, 0.75, abs(s))) * 2.2;
  } else {
    float s = pow(r / 800.0, 2.0) * 800.0 + 2e-4; p = orb.xyz * s;
    float kn = pow(0.5 + 0.5 * sin(9.0 * log(s) + 2.0 * sin(3.1 * log(s))), 4.0);
    col = uJ * vec3(0.78, 0.62, 1.0) * (0.35 + 1.8 * kn) * (1.0 - smoothstep(420.0, 800.0, s)); sz = 0.012 * s + 1e-5;
  }
  vec4 mv = modelViewMatrix * vec4(p * 1e-3, 1.0);
  gl_Position = projectionMatrix * mv;
  float raw = 2.0 * sz * 1e-3 * uProj / max(-mv.z, 1e-12), px = clamp(raw, 1.5, 120.0); gl_PointSize = px;
  if (dot(col, col) > 0.0 && uAv.y > 0.0) col *= exp(-0.921 * avTo(p * 1e-3, sd) * uAv);
  float w = k < 0.5 ? 1.0 / (0.19 * px * px) : 0.05;
  vAcc = vec4(col * w * (k < 0.5 ? uGain : 1.0), 0.0);
  if (dot(col, col) <= 0.0 || mv.z > 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,ln=class{constructor(e,t,n){this.axis=e.clone().normalize();let r=rn[0]+rn[1],i=new Float32Array(r*4),a=new Float32Array(r*4),o=sn(11),c=()=>Math.sqrt(-2*Math.log(o()+1e-9))*Math.cos(6.2832*o()),l=new b().crossVectors(this.axis,new b(0,1,0)).normalize(),u=new b().crossVectors(this.axis,l),d=(e,t)=>this.axis.clone().multiplyScalar(Math.cos(e)).addScaledVector(l,Math.sin(e)*Math.cos(t)).addScaledVector(u,Math.sin(e)*Math.sin(t));for(let e=0;e<r;e++){let t=e<rn[0],n=6.2832*o(),r=d(t?32*Math.PI/180*Math.sqrt(o()):.02*Math.abs(c()),n);!t&&o()<.5&&r.negate();let s=t?an*Math.exp(o()<.7?.42*c():.2+1.3*o()):800*o();i.set([r.x,r.y,r.z,s],e*4),a.set([6.2832*o(),+!t,o(),.03*s+12e-5],e*4)}let f=new me;f.setAttribute(`position`,new S(new Float32Array(r*3),3)),f.setAttribute(`orb`,new S(i,4)),f.setAttribute(`inf`,new S(a,4)),this.material=new D({glslVersion:v,vertexShader:cn(n.uDH.value.length),fragmentShader:t,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:201,uniforms:{...n,uCam:{value:new b},uAv:{value:new b},uProj:{value:1},uGain:{value:1},uB:{value:0},uJ:{value:0}}}),this.points=new s(f,this.material),this.points.frustumCulled=!1}update(e,t,n,r,i){let a=(e,t,n)=>{let r=Math.min(1,Math.max(0,(Math.log(n)-Math.log(e))/(Math.log(t)-Math.log(e))));return r*r*(3-2*r)},o=this.material.uniforms,s=r.nuc||[0,0,0];o.uB.value=s[1]*(1-a(.004,.03,n))*a(2e-6,3e-5,n),o.uJ.value=s[2]*(1-a(4,14,n)),this.points.visible=o.uB.value+o.uJ.value>0,this.points.visible&&(o.uCam.value.copy(e.position),o.uProj.value=t,o.uGain.value=i,o.uAv.value.set(...r.avc||[0,0,0]).multiplyScalar(r.av||0))}},Y=32;function un(){let e=new Uint8Array(1024*Y*4),t=(e,t,n,r)=>{let i=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,2147483647)^Math.imul(r,1274126177);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296};[4,8,16,32].forEach((n,r)=>{let i=Y/n,a=e=>e*e*(3-2*e),o=(e,i,a)=>t(e%n,i%n,a%n,r+1),s=(e,t,n)=>e+(t-e)*n;for(let t=0,n=r;t<Y;t++)for(let r=0;r<Y;r++)for(let c=0;c<Y;c++,n+=4){let l=Math.floor(c/i),u=Math.floor(r/i),d=Math.floor(t/i),f=a(c/i-l),p=a(r/i-u),m=a(t/i-d),h=(e,t)=>s(o(l,u+e,d+t),o(l+1,u+e,d+t),f);e[n]=255*s(s(h(0,0),h(1,0),p),s(h(0,1),h(1,1),p),m)}});let n=new de(e,Y,Y,Y);return n.format=g,n.minFilter=n.magFilter=c,n.wrapS=n.wrapT=n.wrapR=d,n.needsUpdate=!0,n}var dn=`
precision highp sampler3D;
uniform sampler3D uN; uniform vec3 uCam, uR, uU, uF, uPole; uniform vec2 uTan; uniform float uShow, uLight; uniform int uSteps;
in vec2 vUv; out vec4 outColor;
float rIn(float m) { return mix(0.055, 0.24, m * m); } // m = |cos| of the angle from the axis
vec2 swirl(vec2 p, float a) { float c = cos(a), n = sin(a); return vec2(c * p.x - n * p.y, n * p.x + c * p.y); }
float dust(vec3 p) { // per pc
  float r = length(p); if (r < 0.05 || r > 9.0) return 0.0;
  float lr = log2(r), W = smoothstep(-0.6, 2.6, lr); vec3 n = normalize(mix(vec3(0.0, 0.0, 1.0), uPole, W)); // the plane at this radius
  float h = dot(p, n) / r, m = abs(h), b = asin(min(m, 1.0)) / mix(0.52, 0.30, W), i = rIn(m), s = exp(-b * b * mix(b * b, 1.0, W)) * smoothstep(i, i * 1.35, r) * pow(0.25 / max(r, 0.1), 0.65);
  if (s < 0.004) return 0.0;
  float k = floor(lr), e = exp2(-k); vec3 u = vec3(swirl(p.xy, -1.1 * lr), p.z * 1.7) * 0.85; // rotation, faster further in, draws the clouds out into trailing arms
  vec4 a = mix(texture(uN, u * e + 0.31 * k), texture(uN, u * e * 0.5 + 0.31 * (k + 1.0)), lr - k), g = texture(uN, u * e * 3.1 + 0.7);
  float c = dot(a, vec4(0.38, 0.26, 0.14, 0.06)) + 0.10 * g.g + 0.06 * g.b, t = 0.455 + 0.17 * smoothstep(-0.2, 3.0, lr) + 0.10 * b * b * W; // ever fewer clouds further out
  return 30.0 * s * (0.10 * (1.0 - smoothstep(-0.5, 1.6, lr)) + 2.6 * smoothstep(t, t + 0.13, c + 0.05 * min(s, 1.0)));
}
void main() {
  vec3 d = normalize(uF + (vUv.x * 2.0 - 1.0) * uTan.x * uR + (vUv.y * 2.0 - 1.0) * uTan.y * uU);
  float b0 = dot(uCam, d), R = 9.0, q = b0 * b0 - dot(uCam, uCam) + R * R; if (q <= 0.0) discard;
  float t0 = max(-b0 - sqrt(q), 0.0), t1 = -b0 + sqrt(q), D = length(uCam), bi = sqrt(max(D * D - b0 * b0, 0.0)), w = max(bi, 0.04); if (t1 <= 0.0) discard;
  float a0 = asinh((t0 + b0) / w), a1 = asinh((t1 + b0) / w), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), T = 1.0, Tn = 1.0, last = t0; vec3 c = vec3(0.0);
  float core = 1.0 - smoothstep(0.03, 0.12, bi);
  for (int i = 0; i < uSteps; i++) { // steps are shortest where the ray passes closest to the nucleus
    float t = w * sinh(mix(a0, a1, (float(i) + 0.25 + 0.5 * j) / float(uSteps))) - b0, dt = w * sinh(mix(a0, a1, float(i + 1) / float(uSteps))) - b0 - last; last += dt;
    vec3 p = uCam + d * t; float r = length(p), k = dust(p) * smoothstep(0.35, 0.8, t / D); // the wall next to the camera is cut away
    if (k > 0.001) {
      vec3 h = p / r; float sh = 0.0, l = min(0.5 * r, 0.4); // dust between this point and the nucleus
      sh = (dust(p - h * l * 0.15) * 0.4 + dust(p - h * l * 0.6) * 0.6) * l;
      float lit = exp(-sh * 0.4) + 0.16 * exp(-sh * 0.06), f = 0.30 / (r * r + 0.20), mu = dot(d, h);
      vec3 e = mix(vec3(1.0, 0.66, 0.42), vec3(0.95, 0.50, 0.26), min(sh * 0.4, 1.0)) * lit * f * (0.75 + 0.45 * mu * mu); // nuclear light scattered by dust, reddened on the way
      e += vec3(1.0, 0.22, 0.05) * 1.1 * exp(-pow(r / 0.17, 1.2)) * exp(-sh * 0.25); // grains near 1500 K glow deep red
      e += vec3(0.044, 0.025, 0.017) * (0.7 + 1.0 / (1.0 + r)); // starlight and second scatterings in the shade
      float A = 1.0 - exp(-k * dt); c += T * A * e; T *= 1.0 - A; if (t < -b0) Tn = T; if (T < 0.01) { T = 0.0; break; }
    }
  }
  float ts = -uCam.z / d.z; vec3 q3 = uCam + d * ts; float rs = length(q3.xy); // the thin sheet of gas between the clouds and the accretion disk
  if (ts > 0.0 && rs < 0.3 && rs > 0.004) {
    float L = log2(rs), k = floor(L); vec2 u = swirl(q3.xy, -2.6 * L) * 1.3; vec4 a = mix(texture(uN, vec3(u * exp2(-k), 0.31 * k)), texture(uN, vec3(u * exp2(-k - 1.0), 0.31 * (k + 1.0))), L - k);
    float f = smoothstep(0.36, 0.66, dot(a, vec4(0.35, 0.3, 0.2, 0.15))) * smoothstep(0.004, 0.011, rs) * (1.0 - smoothstep(0.05, 0.22, rs));
    c += Tn * f * mix(vec3(2.6, 1.15, 0.42), vec3(0.95, 0.27, 0.10), smoothstep(-6.8, -4.2, L)) * pow(0.012 / rs, 0.75) / max(uLight, 0.05) * 0.16;
  }
  outColor = vec4(c * uShow * uLight, mix(1.0, mix(T, Tn, core), uShow)); // what lies in the clear centre is dimmed only by the near side
}`,fn=class{constructor(e){let t=e.clone().normalize(),n=new b().crossVectors(t,new b(0,1,0)).normalize(),i=new b().crossVectors(t,n),o=()=>({value:new b});this.basis=[n,i,t],this.material=new D({glslVersion:v,vertexShader:`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:dn,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:204,blendSrcAlpha:200,blendDstAlpha:201,uniforms:{uN:{value:un()},uCam:o(),uR:o(),uU:o(),uF:o(),uTan:{value:new y},uShow:{value:0},uLight:{value:1},uSteps:{value:40},uPole:{value:new b(...this.basis.map(e=>e.z))}}}),this.mesh=new a(new r(2,2),this.material),this.mesh.frustumCulled=!1,this.mesh.visible=!1,this.mesh.renderOrder=2}update(e,t,n,r){let i=(e,n)=>{let r=Math.min(1,Math.max(0,Math.log(t/e)/Math.log(n/e)));return r*r*(3-2*r)},a=n?i(45e-6,9e-5)*(1-i(.06,.3)):0;if(this.mesh.visible=a>0,!a)return;let o=this.material.uniforms,s=(e,t,n=1)=>e.value.set(...this.basis.map(e=>e.dot(t)*n)),c=e.matrixWorld.elements,l=Math.tan(e.fov/2*Math.PI/180);s(o.uCam,e.position,1e3),s(o.uR,new b(c[0],c[1],c[2])),s(o.uU,new b(c[4],c[5],c[6])),s(o.uF,new b(-c[8],-c[9],-c[10])),o.uTan.value.set(l*e.aspect,l),o.uShow.value=a,o.uLight.value=Math.max(.05,Math.min(1.6,1.25*(t/.004)**.78)),o.uSteps.value=r?130:40}},pn=4.785e-9,X=2e3,mn=`240.0`,hn=`
uniform vec3 uCam, uR, uU, uF; uniform vec2 uTan; uniform float uGain, uTime; uniform int uKind;
in vec2 vUv; out vec4 outColor;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.y, per), b = mod(i.y + 1.0, per);
  return mix(mix(h2(vec2(i.x, a)), h2(vec2(i.x + 1.0, a)), f.x), mix(h2(vec2(i.x, b)), h2(vec2(i.x + 1.0, b)), f.x), f.y); }
float turb(float lr, float ph) { float u = ph / 6.2831853; // clumps drawn out into trailing arcs; the slant sits in the periodic direction, so the circle closes without a seam
  return ns(vec2(lr * 5.0, u * 5.0 + lr * 3.0), 5.0) * 0.42 + ns(vec2(lr * 13.0 + 7.0, u * 13.0 + lr * 7.0), 13.0) * 0.33 + ns(vec2(lr * 38.0, u * 31.0 + lr * 12.0), 31.0) * 0.25; }
vec3 pl(float T, vec3 x) { return 1.0 / (exp(min(x / T, 60.0)) - 1.0); }
vec3 glow(vec3 p, vec3 n, float detail) { // light of the disk at p, leaving towards -n
  float r = length(p); if (r < 2.6 || r > ${X}.0) return vec3(-1.0);
  float ph = atan(p.y, p.x), om = pow(max(r, 5.0), -1.5), lr = log(r), w = 0.0, q = 0.0;
  for (int k = 0; k < 2; k++) { float f = fract(uTime / ${mn} + 0.5 * float(k)); float a = 1.0 - abs(2.0 * f - 1.0); q += a * a; w += a * (-0.5 + turb(lr + 5.0 * float(k), mod(ph - om * (${mn} * (f - 0.5)) + 628.3185307, 6.2831853))); } // Kepler orbits; two copies in turn, so shear never winds the pattern up
  w = clamp(0.5 + 1.5 * detail * w / sqrt(q), 0.0, 1.0);
  float beta = 1.0 / sqrt(max(r, 6.0) - 2.0), mu = dot(vec3(-sin(ph), cos(ph), 0.0), -n);
  float g = sqrt(1.0 - 2.0 / r) * sqrt(1.0 - beta * beta) / (1.0 - beta * mu);
  float T = 6.0e5 * pow(r, -0.75) * pow(1.0 - 0.93 * sqrt(min(6.0 / r, 1.0)), 0.25) * g * (0.86 + 0.28 * w);
  if (uKind == 2) return vec3(0.7, 0.85, 1.0) * pow(g, 3.0) * exp(-r / 9.0) * 3.0 * (0.6 + 0.8 * w); // hot corona
  vec3 I = pl(T, vec3(2.2e4, 2.64e4, 3.2e4)); float l = dot(I, vec3(0.3, 0.5, 0.2));
  return I / max(l, 1e-9) * pow(l, 0.5) * 0.55 * (0.3 + 1.4 * w) * (1.0 - smoothstep(${(X*.55).toFixed(1)}, ${X}.0, r));
}
vec3 bend(vec3 x, vec3 h) { float r2 = dot(x, x); return -3.0 * h.x * x / (r2 * r2 * sqrt(r2)); }
vec3 look(vec2 uv) { // the light that arrives along one line of sight
  vec3 d = normalize(uF + uv.x * uTan.x * uR + uv.y * uTan.y * uU), x = uCam;
  float b0 = dot(x, d), bi = sqrt(max(dot(x, x) - b0 * b0, 0.0));
  if (bi > ${X}.0) return vec3(0.0);
  if (bi > 700.0) { float t = -x.z / d.z; return t > 0.0 ? max(glow(x + d * t, d, 1.0), 0.0) : vec3(0.0); }
  vec3 L = cross(x, d), h = vec3(dot(L, L)), v = d, a = bend(x, h);
  vec3 sum = vec3(0.0); float left = 1.0, seen = 0.0;
  for (int i = 0; i < 260; i++) { // second-order steps, short near the hole, where light can circle it
    float r = length(x), dt = r * (r > 40.0 ? 0.14 : r > 14.0 ? 0.09 : 0.04);
    vec3 y = x + v * dt + 0.5 * a * dt * dt, n = bend(y, h), w = v + 0.5 * (a + n) * dt;
    if (x.z * y.z < 0.0) { float f = x.z / (x.z - y.z); vec3 p = x + v * (f * dt) + 0.5 * a * f * f * dt * dt, g = glow(p, normalize(mix(v, w, f)), seen < 0.5 ? 1.0 : 0.0); seen += 1.0; // the whole disk is squeezed into its later images: no texture left there
      float o = smoothstep(2.6, 7.5, length(p)); // inside the last stable orbit (6) the gas falls in, thins out and turns transparent
      if (g.x >= 0.0) { sum += left * o * g; left *= 1.0 - o; if (left < 0.01) return sum; } }
    x = y; v = w; a = n; r = length(x);
    if (r < 2.05 || (dot(x, v) > 0.0 && r > ${X}.0)) break;
  }
  return sum;
}
void main() {
  vec2 uv = vUv * 2.0 - 1.0, px = fwidth(uv); vec3 d = normalize(uF + uv.x * uTan.x * uR + uv.y * uTan.y * uU), c = vec3(0.0);
  float b0 = dot(uCam, d);
  if (dot(uCam, uCam) - b0 * b0 < 196.0) { for (int k = 0; k < 4; k++) c += 0.25 * look(uv + px * (k == 0 ? vec2(-0.125, -0.375) : k == 1 ? vec2(0.375, -0.125) : k == 2 ? vec2(0.125, 0.375) : vec2(-0.375, 0.125))); } // four rays a pixel around the shadow, for a clean edge
  else c = look(uv);
  outColor = vec4(c * uGain, 0.0);
}`,gn=class{constructor(e){let t=e.clone().normalize(),n=new b().crossVectors(t,new b(0,1,0)).normalize(),i=new b().crossVectors(t,n);this.basis=[n,i,t];let o=()=>({value:new b});this.material=new D({glslVersion:v,vertexShader:`out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:hn,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:201,uniforms:{uCam:o(),uR:o(),uU:o(),uF:o(),uTan:{value:new y},uGain:{value:1},uTime:{value:0},uKind:{value:1}}}),this.mesh=new a(new r(2,2),this.material),this.mesh.frustumCulled=!1,this.mesh.visible=!1}update(e,t,n,r){if(this.mesh.visible=n>0&&t<3e-4,!this.mesh.visible)return;let i=this.material.uniforms,a=(e,t,n=1)=>e.value.set(...this.basis.map(e=>e.dot(t)*n)),o=e.matrixWorld.elements,s=Math.tan(e.fov/2*Math.PI/180);a(i.uCam,e.position,1/pn),a(i.uR,new b(o[0],o[1],o[2])),a(i.uU,new b(o[4],o[5],o[6])),a(i.uF,new b(-o[8],-o[9],-o[10])),i.uTan.value.set(s*e.aspect,s),i.uTime.value=r*46,i.uKind.value=n===2?2:1,i.uGain.value=n===2?1:n}},Z=null,_n=()=>{if(Z)return Z;Z=new Float32Array(65536);for(let e=0;e<65536;e++){let t=e&32768?-1:1,n=e>>10&31,r=e&1023;Z[e]=n===0?t*2**-14*(r/1024):n===31?r?NaN:t*(1/0):t*2**(n-15)*(1+r/1024)}return Z},Q={stars:[[`logAge`,`logZ`,`logM`,null]],gas:[[`logM`,`logZ`,`logHa`,`logU`],[`cls`,`logN`,`logT`,`logX`]]};async function vn(e,{onProgress:t,onPart:n,parts:r=1/0}={}){let i=await(await fetch(`${e}.json`)).json(),a=e.replace(/[^/]*$/,``),o={meta:i},s=Math.min(r,i.parts.length);for(let e in Q){let t=i.parts[s-1].blocks[e].start+i.parts[s-1].blocks[e].count;o[e]={count:0,total:i.count[e],capacity:t,pos:new Uint16Array(t*4),vel:new Int8Array(t*4),a:Q[e].map(()=>new Uint8Array(t*4))}}for(let e=0;e<s;e++){let r=i.parts[e],s=await fetch(a+r.file),c=0;if(!s.ok)throw Error(`${r.file}: ${s.status}`);let l=new TransformStream({transform(n,i){c+=n.length,e||t?.(Math.min(1,c/r.size)),i.enqueue(n)}}),u=await new Response(s.body.pipeThrough(l).pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer();e||(o.buf=u);for(let e in Q){let{start:t,count:n,offset:i}=r.blocks[e],a=o[e],s=i;a.pos.set(new Uint16Array(u,s,n*4),t*4),s+=n*8,a.vel.set(new Int8Array(u,s,n*4),t*4),s+=n*4;for(let e of a.a)e.set(new Uint8Array(u,s,n*4),t*4),s+=n*4;a.count=t+n}await n?.(o,e)}return o}function yn(e,t,n=e[t].count,r=null){let i=e[t],a={},o=_n(),s=e.meta.vmax[t],c=e=>!r||r.includes(e);return[`x`,`y`,`z`].forEach((e,t)=>{if(!c(e))return;let r=a[e]=new Float32Array(n);for(let e=0;e<n;e++)r[e]=o[i.pos[e*4+t]]}),[`vx`,`vy`,`vz`].forEach((e,t)=>{if(!c(e))return;let r=a[e]=new Float32Array(n);for(let e=0;e<n;e++){let n=i.vel[e*4+t]/127;r[e]=n*Math.abs(n)*s}}),Q[t].forEach((r,o)=>r.forEach((r,s)=>{if(!r||!c(r))return;let[l,u]=e.meta.ranges[t][r],d=a[r]=new Float32Array(n),f=i.a[o];for(let e=0;e<n;e++)d[e]=l+(u-l)*f[e*4+s]/255})),a}var bn=400;function xn(e){let t=e.pos.length*bn,n=Object.fromEntries([`x`,`y`,`z`,`vx`,`vy`,`vz`,`logAge`,`logZ`,`logM`,`logH`].map(e=>[e,new Float32Array(t)])),r=7,i=()=>(r=r*16807%2147483647,r/2147483647),a=()=>Math.sqrt(-2*Math.log(i()+1e-9))*Math.cos(6.2832*i());return e.pos.forEach((t,r)=>{for(let o=0,s=r;o<bn;o++,s+=e.pos.length){let o=Math.min(.045,.003/Math.sqrt((i()+1e-4)**(-2/3)-1+1e-6)),c=2*i()-1,l=6.2832*i(),u=Math.sqrt(1-c*c);n.x[s]=t[0]+o*u*Math.cos(l),n.y[s]=t[1]+o*u*Math.sin(l),n.z[s]=t[2]+o*c,n.vx[s]=e.vel[r][0]+5*a(),n.vy[s]=e.vel[r][1]+5*a(),n.vz[s]=e.vel[r][2]+5*a(),n.logAge[s]=e.feh[r]<-1?10.1:10.05,n.logZ[s]=e.feh[r],n.logM[s]=e.logM[r]-Math.log10(bn),n.logH[s]=-3.35}}),{count:t,cols:n}}var Sn={sigstar:[`stars`,e=>10**e.aM*rt(e.aAge),1e5],s_ha:[`gas`,e=>10**e.aHa,1e38],s_o3:[`gas`,e=>10**e.aO3,1e38],r_o3hb:[`gas`,e=>10**e.aHb,1e38],r_n2ha:[`gas`,e=>10**e.aHa,1e38],r_s2ha:[`gas`,e=>10**e.aHa,1e38],bpt:[`gas`,e=>10**e.aHa,1e38],source:[`gas`,e=>10**e.aHa,1e38],ne:[`gas`,e=>10**e.aS2,1e38],ew_ha:[`gas`,e=>10**e.aHa,1e38]},Cn={stars:{aAge:`logAge`,aZ:`logZ`,aM:`logM`},gas:{aHa:`logHa`,aHb:`logHb`,aO3:`logO3`,aN2:`logN2`,aS2:`logS2`,aO1:`logO1`,aM:`logM`,aZ:`logZ`}};function wn(e,t){if(e===`gas`){let e=t.x.length,n={logHb:`hb`,logO3:`o3`,logN2:`n2`,logS2:`s2`,logO1:`o1`};for(let r in n)t[r]=new Float32Array(e);for(let r=0;r<e;r++){let e=xt(t.logHa[r],t.logZ[r],t.logU[r],Math.round(t.cls[r]),t.logN[r]);for(let i in n)t[i][r]=e[n[i]]}}return t}function Tn(e,t){let n=16.5,r=(2*n/220)**2,i={},a={},o=(e,t)=>e[Math.min(e.length-1,Math.max(0,Math.floor(t*(e.length-1))))];for(let s of t){let t={range:s.range?s.range.slice():null,mask:-1/0},c=s.js?[s.js.cloud,s.js.w,s.unit??(s.js.cloud===`stars`?1e5:1e38)]:Sn[s.key];if(c){let[i,l,u]=c,d=Math.min(e[i].count,15e4),f=Cn[i],p=e[i].total/d,m=a[i]||=wn(i,yn(e,i,d)),h=new Float64Array(48400),ee=new Float64Array(48400),g={};for(let e=0;e<d;e++){let t=Math.floor((m.x[e]+n)/(2*n)*220),r=Math.floor((m.y[e]+n)/(2*n)*220);if(t<0||r<0||t>=220||r>=220)continue;for(let t in f)g[t]=m[f[t]][e];g.vlos=0;let i=l(g)*p;i>0&&(h[r*220+t]+=i,s.js?.v&&(ee[r*220+t]+=i*s.js.v(g)))}let _=[];for(let e=0;e<h.length;e++)h[e]>0&&_.push(Math.log10(h[e]/r));if(_.sort((e,t)=>e-t),t.mask=o(_,.12)-Math.log10(u),!t.range){if(s.mode===`logsum`)t.range=[o(_,.18),o(_,.9995)+.35];else if(s.js?.range)t.range=s.js.range.slice();else if(s.js?.v){let e=10**o(_,.3)*r,n=[];for(let t=0;t<h.length;t++)h[t]>e&&n.push(ee[t]/h[t]);n.sort((e,t)=>e-t),t.range=[o(n,.02),o(n,.98)],s.add&&(t.range=t.range.map(e=>e))}}}t.range||=[0,1],i[s.key]=t}return i}var En=30,Dn=matchMedia(`(pointer: coarse)`).matches||innerWidth<760,On=.01,$=new b,kn=e=>e<.5?4*e*e*e:1-(-2*e+2)**3/2;function An(e){let t=pt[e]||pt.viridis,n=new Uint8Array(1024);for(let e=0;e<256;e++)n[e*4]=t[e*3],n[e*4+1]=t[e*3+1],n[e*4+2]=t[e*3+2],n[e*4+3]=255;let r=new le(n,256,1,g);return r.magFilter=r.minFilter=c,r.colorSpace=``,r.needsUpdate=!0,r}var jn=e=>new b(parseInt(e.slice(1,3),16)/255,parseInt(e.slice(3,5),16)/255,parseInt(e.slice(5,7),16)/255),Mn=class{constructor(e){this.canvas=e,this.renderer=new pe({canvas:e,antialias:!1,alpha:!0,premultipliedAlpha:!0,powerPreference:`high-performance`}),this.renderer.setClearColor(0,0),this.renderer.autoClear=!1,this.canvas.addEventListener(`webglcontextrestored`,()=>{this.keep=.02,this.ceil=.03,this._ceilAt=1/0,this.fences=[],this.painter.cut=!0,this.dirty=!0}),this.dpr=this.fullDpr=Math.min(Dn?1.5:2,window.devicePixelRatio||1),this.fit=1,this.coarse=.72,this.renderer.setPixelRatio(this.dpr),this.camera=new m(En,2,.05,400),this.camera.up.set(0,0,1),this.camera.position.set(0,-34,20),this.accScene=new re,this.overScene=new re,this.rt=null,this.field=`composite`,this.cmap=null,this.ranges={},this.mats=new Map,this.luts=new Map,this.anchor=null,this.hit=null,this.controls=null,this.dirty=!0,this.tween=null,this.autoRotate=0,this.listeners=new Set,this.painter=new nn(this),this.keep=.16,this.pace=16,this.ceil=1,this.gain={stars:1,gas:1,nuc:1},this.aim={...this.gain},this.last=0,this.resolveMat=new D({glslVersion:v,vertexShader:Ut,fragmentShader:Kt,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,uniforms:{uAcc:{value:null},uLut:{value:An(`viridis`)},uMode:{value:0},uPxArea:{value:1},uUnit:{value:1},uLo:{value:0},uHi:{value:1},uMask:{value:-99},uMul:{value:1},uAdd:{value:0},uLinear:{value:0},uBloom:{value:null},uSat:{value:1.45},uC0:{value:new b},uC1:{value:new b},uC2:{value:new b},uC3:{value:new b}}}),this.quad=new a(new r(2,2),this.resolveMat),this.quadScene=new re,this.quadScene.add(this.quad),this.quadCam=new i(-1,1,1,-1,0,1);let t=(e,t={})=>new D({glslVersion:v,vertexShader:Ut,fragmentShader:e,depthTest:!1,depthWrite:!1,blending:0,uniforms:{uTex:{value:null},uPx:{value:new y},...t}});this.brightMat=t(Wt,{uPxArea:{value:1}}),this.blurMat=t(Gt),this.meterRT=new x(128,72,{type:ve,format:g,depthBuffer:!1}),this.sight=null,requestAnimationFrame(this._frame)}on(e){return this.listeners.add(e),()=>this.listeners.delete(e)}_emit(e,t){for(let n of this.listeners)n(e,t)}setData(e,t){this.gal=e,this.ranges=t,this.agnAxis=new b(...e.meta.agn.axis),this.dustTex=Yt(e);let n=(e,t,n,r)=>{let i=new s(t,new fe);return i.frustumCulled=!1,Object.assign(i.userData,{cloud:e,count:n,total:r}),i.onBeforeRender=(e,t,n,r,a)=>{a.uniforms?.uWeight&&(a.uniforms.uWeight.value=i.userData.weight,a.uniforms.uGrow.value=i.userData.grow,a.uniformsNeedUpdate=!0)},this.accScene.add(i),i};for(let t of[`stars`,`gas`]){let r=e[t],i=tn(r,0,Math.floor(r.total/24));this[t]=n(t,i,r.count,r.total)}let r=xn(e.meta.clusters),i=r.cols,a=e.meta.ranges.stars,o=e.meta.vmax.stars,c=(...e)=>{let t=new Float32Array(r.count*4);for(let n=0;n<r.count;n++)e.forEach((e,r)=>{t[n*4+r]=e(n)});return new S(t,4)},l=new me,u=e=>t=>Math.sign(i[e][t])*Math.sqrt(Math.abs(i[e][t])/o),d=e=>t=>(i[e][t]-a[e][0])/(a[e][1]-a[e][0]);l.setAttribute(`pos4`,c(e=>i.x[e],e=>i.y[e],e=>i.z[e],e=>i.logH[e])),l.setAttribute(`v4`,c(u(`vx`),u(`vy`),u(`vz`))),l.setAttribute(`a0`,c(d(`logAge`),d(`logZ`),d(`logM`))),this.clusters=n(`stars`,l,r.count,r.count),this.dustView=new $t(e,this.dustTex),this.nucleus=new ln(this.agnAxis,Ht,Xt(e,this.dustTex)),this.accScene.add(this.nucleus.points),this.disk=new gn(this.agnAxis),this.accScene.add(this.disk.mesh),this.torus=new fn(this.agnAxis),this.accScene.add(this.torus.mesh),this.setField(this.field)}addPart(e){for(let t of[`stars`,`gas`])this[t].userData.count=e[t].count;this._paceAt=performance.now()+500,this.dirty=!0}_material(e,t){let n=`${e}|${t}`;if(this.mats.has(n))return this.mats.get(n);let r=K[e],i=r[t],a=null;return i&&(a=new D({glslVersion:v,vertexShader:Vt(i,t,{dust:!!(r.band&&r.av),torus:!!r.together}),fragmentShader:Ht,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:201,blendEquationAlpha:100,blendSrcAlpha:201,blendDstAlpha:201,uniforms:{uFwd:{value:new b},uProj:{value:1},uSize:{value:t===`gas`?1.25:1.35},uGain:{value:1},uWeight:{value:1},uGrow:{value:1},uLift:{value:1},uCam:{value:new b},uAv:{value:new b(...r.avc||[0,0,0]).multiplyScalar(r.av||0)},uVmax:{value:this.gal.meta.vmax[t]},...Object.fromEntries(Q[t].flatMap((e,n)=>[`uLo`,`uHi`].map((r,i)=>[r+n,{value:new w(...e.map(e=>e?this.gal.meta.ranges[t][e][i]:0))}]))),...r.band&&r.av?this.dustView.shared:{}}})),this.mats.set(n,a),a}setField(e,t=null){this.field=e,this.cmap=t;let n=K[e];this._meterAt=0,this.painter.cut=!0;for(let t of[this.stars,this.gas,this.clusters]){if(!t)continue;let n=this._material(e,t.userData.cloud);t.visible=!!n,n&&(t.material=n)}let r=this.resolveMat.uniforms,i=this.ranges[e]||{range:[0,1],mask:-99};r.uMode.value=qt[n.mode],r.uUnit.value=n.unit??1,r.uLo.value=i.range[0],r.uHi.value=i.range[1],r.uMask.value=i.mask,r.uMul.value=n.mul??1,r.uAdd.value=n.add??0,r.uLinear.value=+!!n.linear;let a=t||n.cmap||`viridis`;this.luts.has(a)||this.luts.set(a,An(a)),r.uLut.value=this.luts.get(a);let o=n.mode===`bpt`?[`#8fb6ff`,`#7fd0a8`,`#ff6a3d`,`#ffd166`]:[`#8fb6ff`,`#ff6a3d`,`#c8a2ff`,`#ffffff`];[r.uC0,r.uC1,r.uC2,r.uC3].forEach((e,t)=>e.value.copy(jn(o[t]))),this.dirty=!0,this._scheduleAuto(60),this._emit(`field`,e)}range(e=this.field){return(this.ranges[e]||{}).range||[0,1]}autoRange(){if(!this.rt||!this.gal||K[this.field].mode===`composite`)return;let e=K[this.field],t=this.renderer,n=t.getContext(),r=this.rt.width,i=this.rt.height,a=new Float32Array(r*i*4);try{if(t.setRenderTarget(this.rt),n.readPixels(0,0,r,i,n.RGBA,n.FLOAT,a),t.setRenderTarget(null),n.getError())return}catch{return}let o=this.resolveMat.uniforms,s=o.uPxArea.value,c=e.unit??1,l=(e,t)=>e[Math.min(e.length-1,Math.max(0,Math.floor(t*(e.length-1))))],u=[];for(let e=0;e<i;e+=3)for(let t=0;t<r;t+=3){let n=a[(e*r+t)*4];n>0&&u.push(Math.log10(n/s))}if(u.length<50)return;u.sort((e,t)=>e-t);let d=this.ranges[e.key]||(this.ranges[e.key]={});d.mask=l(u,.2);let f=10**l(u,.35)*s,p=[];if(!e.range){for(let t=0;t<i;t+=3)for(let n=0;n<r;n+=3){let i=(t*r+n)*4,o=a[i],l=a[i+1],u=a[i+2];if(e.mode===`logsum`){o>0&&p.push(Math.log10(o*c/s));continue}if(o>f){if(e.mode===`mean`)p.push(l/o*(e.mul??1)+(e.add??0));else if(e.mode===`sigma`){let e=l/o;p.push(Math.sqrt(Math.max(0,u/o-e*e))*1e3)}else e.mode===`ratio`&&l>0?p.push(Math.log10(l/o)):e.mode===`ewlog`&&l>0&&p.push(Math.log10(o/l))}}if(p.length>30){p.sort((e,t)=>e-t);let t=e.mode===`logsum`?l(p,.25):l(p,.02),n=e.mode===`logsum`?l(p,.998):l(p,.98);if(e.symmetric){let e=Math.max(Math.abs(t),Math.abs(n));t=-e,n=e}n-t<.001&&(n=t+1),d.range=[t,n]}}d.range&&(o.uLo.value=d.range[0],o.uHi.value=d.range[1]),o.uMask.value=d.mask,this.dirty=!0,this._emit(`range`,e.key)}_scheduleAuto(e=380){clearTimeout(this._autoT),this._autoT=setTimeout(()=>{this._autoPending=!0,this.dirty=!0},e)}attach(e,t,n={}){if(this.anchor=e,this.canvas.classList.toggle(`on`,!!e),this.controls&&=(this.controls.dispose(),null),this.hit=t,t){let e=new Ee(this.camera,t);e.enableDamping=!0,e.dampingFactor=.08,e.rotateSpeed=.6,e.zoomSpeed=1.3,e.minDistance=22e-8,e.maxDistance=90,e.enablePan=!0,e.screenSpacePanning=!0,e.target.copy(this.target||new b),e.addEventListener(`change`,()=>{this.dirty=!0,this._movedAt=performance.now(),this._emit(`camera`)}),e.addEventListener(`start`,()=>{this.tween=null,this.autoRotate=0,this._emit(`interact`)}),e.addEventListener(`end`,()=>this._scheduleAuto()),this.controls=e}this.autoRotate=n.autoRotate||0,n.view&&this.flyTo(n.view,n.ms??1300),this.dirty=!0}_view(){return 2*this.camera.position.distanceTo(this.target||$)*Math.tan(this.camera.fov/2*Math.PI/180)}_lift(e,t){let n=Math.min(1,Math.max(0,Math.log(t/4)/Math.log(4)));return Math.exp(Math.log(Math.max(1e-6,e.gas/e.stars))*(1-n))}flyTo(e,t=1200){let n={pos:this.camera.position.clone(),target:(this.controls?.target||this.target||new b).clone()},r={pos:new b(...e.pos),target:new b(...e.target||[0,0,0])};if(t<=0||matchMedia(`(prefers-reduced-motion: reduce)`).matches){this._setCam(r.pos,r.target);return}this.tween={from:n,to:r,t0:performance.now(),ms:t}}remeter(e=2500){this._meterUntil=performance.now()+e,this.dirty=!0}place(e,t){this._movedAt=performance.now(),this.tween=null,this._setCam(new b(...e),new b(...t))}_setCam(e,t){this.camera.position.copy(e),this.target=t.clone(),this.controls&&this.controls.target.copy(t),this.camera.lookAt(t),this.dirty=!0}agnView(){if(!this.agnAxis)return null;let e=new b().subVectors(this.camera.position,this.target||new b).normalize(),t=Math.acos(Math.min(1,Math.abs(e.dot(this.agnAxis))))*180/Math.PI,n=this.gal.meta.agn.halfOpening;return{angle:t,type:t<n?1:2,half:n}}pointAt(e,t){let n=this.anchorRect,r=new b((e-n.left)/n.width*2-1,-((t-n.top)/n.height*2-1),.5).unproject(this.camera).sub(this.camera.position).normalize(),i=new b;return this.camera.getWorldDirection(i),this.camera.position.clone().addScaledVector(r,this.camera.position.distanceTo(this.target||$)/r.dot(i)).toArray()}screenOf(e){let t=this.anchorRect,n=new b(...e).project(this.camera);return t&&n.z<1&&Math.abs(n.x)<1&&Math.abs(n.y)<1?{x:t.left+(n.x+1)/2*t.width,y:t.top+(1-n.y)/2*t.height}:null}aperture(e,t,r,i=[1,1]){this.canvas.getBoundingClientRect();let a=this.anchorRect;if(!a)return null;let o=(e-a.left)/a.width*2-1,s=-((t-a.top)/a.height*2-1),c=new n().multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse),l=new b;this.camera.getWorldDirection(l);let u=new b(o,s,-1).unproject(this.camera),d=new b(o,s,1).unproject(this.camera).clone().sub(u).normalize(),f=2*this.camera.position.distanceTo(this.target||new b)*Math.tan(this.camera.fov/2*Math.PI/180)/a.height;return{vp:Array.from(c.elements),cam:this.camera.position.toArray(),fwd:l.toArray(),ndc:[o,s],rx:r*i[0]/a.width*2,ry:r*i[1]/a.height*2,rKpc:r*f,origin:u.toArray(),dir:d.toArray(),agn:this.agnView()}}_setSight(e,t,n){this.sight&&(this.overScene.remove(this.sight),this.sight.geometry.dispose());let r=e.dot(t),i=e.lengthSq()-484,a=r*r-i;if(a<0){this.sight=null;return}let o=-r-Math.sqrt(a),s=-r+Math.sqrt(a),c=e.clone().addScaledVector(t,o),l=e.clone().addScaledVector(t,s),u=new et;u.setPositions([c.x,c.y,c.z,l.x,l.y,l.z]);let d=new He({color:16757355,linewidth:2.2,transparent:!0,opacity:.95,depthTest:!1});d.resolution.set(this.size?.w||1,this.size?.h||1),this.sight=new tt(u,d),this.sight.userData.r=n,this.overScene.add(this.sight),this.dirty=!0}clearSight(){this.sight&&(this.overScene.remove(this.sight),this.sight=null,this.dirty=!0)}_frame=e=>{if(requestAnimationFrame(this._frame),!this.anchor||!this.anchor.isConnected||!this.gal)return;let t=this.anchor.getBoundingClientRect();this.anchorRect=t;let n=t.bottom>0&&t.top<innerHeight;if(this.canvas.style.visibility=n?`visible`:`hidden`,!n)return;this.canvas.style.transform=`translate(${t.left}px, ${t.top}px)`;let r=Math.round(t.width),i=Math.round(t.height);if((!this.size||this.size.w!==r||this.size.h!==i)&&this._resize(r,i),this.tween){let t=Math.min(1,(e-this.tween.t0)/this.tween.ms),n=kn(t),{from:r,to:i}=this.tween,a=r.target.clone().lerp(i.target,n),o=e=>new b(e.x,e.z,e.y),s=new C().setFromVector3(o(r.pos.clone().sub(r.target))),c=new C().setFromVector3(o(i.pos.clone().sub(i.target))),l=c.theta-s.theta;l>Math.PI&&(l-=2*Math.PI),l<-Math.PI&&(l+=2*Math.PI);let u=new C(s.radius*(c.radius/s.radius)**+n,s.phi+(c.phi-s.phi)*n,s.theta+l*n),d=o(new b().setFromSpherical(u));this._setCam(a.clone().add(d),a),t>=1&&(this.tween=null,this._scheduleAuto(120)),this._emit(`camera`)}else if(this.autoRotate&&!this.controls?.dragging){let e=this.target||new b,t=this.camera.position.clone().sub(e).applyAxisAngle(new b(0,0,1),this.autoRotate*.016);this._setCam(e.clone().add(t),e),this._emit(`camera`)}this.controls&&this.controls.update(),this._advance(e),this.moving=!!this.tween||!!this.autoRotate||e-(this._movedAt||-1e9)<140;let a=this.moving?this.coarse:1;a!==this.fit&&(this.fit=a,this.dpr=this.fullDpr*a,this._resize(r,i));let o=this.renderer.getContext(),s=this.fences||=[];for(;s.length&&o.clientWaitSync(s[0],0,0)!==o.TIMEOUT_EXPIRED;)o.deleteSync(s.shift());s.length>1&&e-this._sent<2e3||(this.dirty||this.painter.calm<2)&&(this.dirty&&(this.painter.calm=0),this._render(),this._autoPending&&(this._autoPending=!1,this.autoRange(),this._render()),s.push(o.fenceSync(o.SYNC_GPU_COMMANDS_COMPLETE,0)),o.flush(),e-this._sent<400&&(this.pace+=(e-this._sent-this.pace)*.12,this._pace(e)),this._sent=e)};_resize(e,t){this.size={w:e,h:t},this.renderer.setDrawingBufferSize(e,t,this.dpr),this.canvas.style.width=`${e}px`,this.canvas.style.height=`${t}px`,this.camera.aspect=e/t,this.camera.fov=e/t<1.25?Math.min(58,En*(1.25/(e/t))**.75):En,this.camera.updateProjectionMatrix();let n=Math.round(e*this.dpr),r=Math.round(t*this.dpr);this.rt?.dispose(),this.rt=new x(n,r,{type:f,format:g,depthBuffer:!1,minFilter:c,magFilter:c}),this.painter.resize(this.rt),this.bloom?.forEach(e=>e.dispose()),this.bloom=[0,1].map(()=>new x(Math.max(1,n>>2),Math.max(1,r>>2),{type:f,format:g,depthBuffer:!1})),this.resolveMat.uniforms.uBloom.value=this.bloom[0].texture,this.resolveMat.uniforms.uAcc.value=this.rt.texture,this.sight&&this.sight.material.resolution.set(e,t),this.dirty=!0,this._scheduleAuto(200)}_pace(e){if(!(e<(this._paceAt||0))){if(this.pace>25&&this.keep<=.1&&this.coarse>.5){this.coarse=Math.max(.5,this.coarse*.85),this._paceAt=e+1500;return}this.pace>25&&this.keep>.1?(this.keep=Math.max(.1,this.keep*(this.pace>60?.5:.8)),this.ceil=this.keep,this._ceilAt=e+2e4,this._paceAt=e+300):this.pace<9&&this.keep>.6&&this.coarse<1?(this.coarse=1,this._paceAt=e+1500):this.pace<20&&this.keep<this.ceil&&(this.keep=Math.min(this.ceil,this.keep*1.2),this._paceAt=e+150),e>(this._ceilAt||0)&&(this.ceil=1)}}_advance(e){let t=Math.min(.05,(e-this.last)/1e3),n=this._view();if(this.last=e,this.disk.mesh.visible&&n<6e-5&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches&&(this.time=(this.time||0)+t,this.dirty=!0),K[this.field].mode!==`composite`)return;let r=Math.abs(Math.log(n/(this._lastView||n)))>1e-4;if(this._lastView=n,r&&(this._meterUntil=e+500,this._movedAt=e),!this._meterAt||e<(this._meterUntil||0)&&e-this._meterAt>180){let t=!this._meterAt;this._meterAt=e,this._meter(),t&&(this.gain={...this.aim},this.painter.cut=!0),this.dirty=!0}for(let e in this.gain){let n=Math.log(this.aim[e]/this.gain[e]);Math.abs(n)>.004&&(this.gain[e]*=Math.exp(n*(1-Math.exp(-t*7))),this.dirty=!0)}}_uniforms(e,t){let n=this.camera,r=n.position.distanceTo(this.target||$),i=Math.tan(n.fov/2*Math.PI/180),a=Math.min(.05,r*.02);Math.abs(a/n.near-1)>.02&&(n.near=a,n.updateProjectionMatrix()),n.updateMatrixWorld();let o=new b;n.getWorldDirection(o);let s=K[this.field],c=s.mode===`composite`,l=2*r*i;for(let[r,a]of[[`stars`,this.stars],[`gas`,this.gas]]){let u=a.material.uniforms;a.visible=!!this._material(this.field,r)&&!(c&&l<(r===`stars`?.002:35e-5)),r===`stars`&&(this.clusters.visible=a.visible&&l>.001),u?.uFwd&&(u.uFwd.value.copy(o),u.uProj.value=e/(2*i),u.uCam.value.copy(n.position),u.uGain.value=c?(r===`gas`&&s.together?t.stars:t[r])/(l/e)**2*(r===`gas`?Math.min(1,Math.max(0,Math.log(l/35e-5)/1.2)):1):1,u.uLift.value=s.together?t.stars===t.gas?-1:this._lift(t,l):1)}return this.nucleus.update(n,e/(2*i),c?l:1e3,s,t.nuc*e*e*1e-5),this.disk.update(n,c?l:1e3,s.disk||0,(this.time||0)%1e4),this.torus.update(n,c?l:1e3,s.together,!this.moving),c?1:(l/e)**2}_meter(){let e=this.meterRT,t=this.renderer,n=t.getContext(),r=new Float32Array(e.width*e.height*4),i=this._uniforms(e.height,{stars:On,gas:On,nuc:On}),a={stars:this.stars,gas:this.gas,nuc:this.nucleus.points},o=Object.fromEntries(Object.entries(a).map(([e,t])=>[e,t.visible])),s={...K[this.field].want,nuc:[.975,.42]},c=this.disk.mesh.visible,l=this.torus.mesh.visible,u=this.clusters.visible;this.disk.mesh.visible=this.torus.mesh.visible=this.clusters.visible=!1,this.dustView.update(t,this.camera,this.camera.position.distanceTo(this.target||$),!1);let d=this._view(),f=Math.max(.12,Math.min(1,(d/.3)**.6)),p=Math.max(.03,Math.min(1,(d/.0012)**1.5));for(let c in a){if(!o[c])continue;for(let e in a)a[e].visible=e===c;t.setRenderTarget(e),t.setClearColor(0,0),t.clear(),c===`nuc`?t.render(this.accScene,this.camera):this.painter.share(.08),n.readPixels(0,0,e.width,e.height,n.RGBA,n.FLOAT,r);let l=[];for(let e=0;e<r.length;e+=4){let t=r[e]*.3+r[e+1]*.5+r[e+2]*.2;t>0&&l.push(t/i)}if(n.getError()||l.length<30)continue;l.sort((e,t)=>e-t);let u=e=>l[Math.floor(e*(l.length-1))],d=c===`stars`?.62/u(.975):0xe8d4a51000;this.aim[c]=Math.min(0xe8d4a51000,d,s[c][1]/u(s[c][0]))*On*(c===`stars`?f:c===`gas`?p:1)}for(let e in a)a[e].visible=o[e];this.disk.mesh.visible=c,this.torus.mesh.visible=l,this.clusters.visible=u,t.setRenderTarget(null)}_render(){this.dirty=!1;let e=this.camera,t=this.renderer,n=K[this.field].mode===`composite`,r=this._uniforms(this.size.h*this.dpr,this.gain);if(this.resolveMat.uniforms.uPxArea.value=r,this.painter.paint(this.rt,e.position.distanceTo(this.target||$)),n){let[e,n]=this.bloom,i=(e,n,r,i,a)=>{e.uniforms.uTex.value=n,e.uniforms.uPx.value.set(i,a),this.quad.material=e,t.setRenderTarget(r),t.render(this.quadScene,this.quadCam)};this.brightMat.uniforms.uPxArea.value=r,i(this.brightMat,this.rt.texture,e,1/this.rt.width,1/this.rt.height);for(let t of[1,2.6])i(this.blurMat,e.texture,n,t/e.width,0),i(this.blurMat,n.texture,e,0,t/e.height);this.quad.material=this.resolveMat}t.setRenderTarget(null),t.clear(),t.render(this.quadScene,this.quadCam),t.render(this.overScene,e)}};export{Ft as a,ot as c,st as d,lt as f,fn as i,ct as l,Tn as n,pt as o,vn as r,mt as s,Mn as t,K as u};