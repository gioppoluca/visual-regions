"""Render genuine overhead 3D grasping animation; run with Blender --background --python.
No existing sprite is warped. Each frame is a fresh render of a posed 3D surface.
"""
import bpy, math, sys, json, time
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
OUT=Path(args[0]) if args else ROOT/'rendered-tentacles'
FRAMES=96;SIZE=384;RINGS=65;SIDES=32
LENGTHS=[3.4,3.4,4.8,3.4,3.4,3.4,3.4,3.4]
CAMERA_SCALES=[6.4,6.4,10.4,6.4,6.4,6.4,6.4,6.4]
OUT.mkdir(parents=True,exist_ok=True)
def smooth(a,b,t):
    t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)
def track(t,values):
    keys=[0,.16,.40,.57,.79,1]
    for i in range(len(keys)-1):
        if t<=keys[i+1]:
            v=smooth(keys[i],keys[i+1],t);return values[i]*(1-v)+values[i+1]*v
    return values[-1]
MOTIONS=[('reach','sweep','rear'),('sweep','rear','reach'),('rear','reach','coil'),('coil','sweep','rear'),
         ('overhead','reach','sweep'),('reach','overhead','coil'),('sweep','coil','overhead'),('rear','overhead','reach')]
def pose(variant,frame):
    phase=frame/FRAMES*3;action=min(2,int(phase));t=phase-action;kind=MOTIONS[variant][action]
    reach=track(t,[0,0,1,1,.1,0])*{'reach':1,'sweep':.9,'rear':.55,'coil':.55,'overhead':.3}[kind]
    grip=track(t,[.7,.25,0,1,1,.7])
    lift=.12+{'reach':.08,'sweep':.18,'rear':.78,'coil':.48,'overhead':.88}[kind]*smooth(.10,.36,t)*(1-smooth(.62,.94,t))
    hand=1 if variant%2==0 else -1
    # Turn at the rooted 3D stem while the arm is coiled, then strike into another sector.
    yaw=math.pi/2+hand*((action-1)*math.tau/3+math.tau/3*smooth(0,.22,t))
    sweep=track(t,[0,-.55,.65,-.25,0,0])*(1.9 if kind=='sweep' else .45)
    return reach,grip,lift,yaw+sweep,kind

def joint_angles(variant,s,frame):
    phase=math.tau*frame/FRAMES;base=smooth(.03,.20,s)
    if variant==0:
        # Reach upward, then curl the distal third around an overhead target.
        up=.5+.5*math.sin(phase)
        grip=(.5+.5*math.sin(2*phase-.8))*(.25+.75*up)
        heading=.9+.45*math.sin(phase)+(.25+2.6*grip)*smooth(.52,1,s)
        elevation=1.5*(1-base)+base*(.85+.55*up)-1.5*grip*smooth(.64,1,s)
    elif variant==1:
        # A persistent low S-curve scouts the floor without withdrawing to the root.
        heading=.7+.65*math.sin(phase)+.85*math.sin(2.8*math.pi*s-phase)*smooth(.03,.35,s)
        elevation=1.5*(1-base)+base*(.035+.035*math.cos(math.tau*s-phase))
    elif variant==2:
        # Longer arm: a travelling vertical wave propagates out along the extended body.
        heading=.55+.18*math.sin(phase)+.40*math.sin(math.tau*1.1*s-phase)*base
        elevation=1.5*(1-base)+base*(.24+.16*math.sin(phase)+.48*math.sin(math.tau*1.15*s-phase))
    elif variant==3:
        # Two short whip cracks with a delayed joint release; slower recovery between hits.
        q=(frame/FRAMES*2)%1;hand=1 if frame/FRAMES<.5 else -1
        snap=smooth(.12+.10*s,.17+.10*s,q)*(1-smooth(.36+.07*s,.85,q))
        follow=-1.2+2.4*smooth(.20+.08*s,.32+.08*s,q)
        heading=.6+1.2*math.cos(phase)+(1-snap)*1.1*math.sin(math.tau*s)+hand*snap*follow
        elevation=1.5*(1-base)+base*(.14+.24*snap+.08*math.sin(math.tau*s-phase))
    else:
        reach,grip,lift,yaw,kind=pose(variant,frame)
        hand=1 if variant%2==0 else -1;curl=[4.3,4.0,5.5,4.8,3.8,5.8,4.6,5.0][variant]
        heading=yaw+hand*(curl*(1-.9*reach)*s**1.25+3.1*grip*smooth(.58,1,s))
        elevation=1.5*(1-base)+(.12+1.3*lift)*base+.1*math.sin(s*math.pi)-grip*(.25+lift)*smooth(.70,1,s)
    return heading,elevation

def spine(variant,frame):
    points=[Vector((0,0,.04))]
    for i in range(1,RINGS):
        s=(i-.5)/(RINGS-1);heading,elevation=joint_angles(variant,s,frame)
        delta=Vector((math.cos(heading)*math.cos(elevation),math.sin(heading)*math.cos(elevation),math.sin(elevation)))*(LENGTHS[variant]/(RINGS-1))
        points.append(points[-1]+delta)
    frames=[]
    for i,p in enumerate(points):
        tangent=(points[min(i+1,RINGS-1)]-points[max(0,i-1)]).normalized();normal=Vector((0,0,1)).cross(tangent)
        if normal.length<.01:normal=Vector((1,0,0))
        normal.normalize();binormal=tangent.cross(normal).normalized();s=i/(RINGS-1)
        radius=(.48*(1-s)**.85+.015)*(1+.025*math.sin(s*155))
        frames.append((p,tangent,normal,binormal,radius))
    return frames
# Fresh deterministic scene.
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=False;scene.cycles.max_bounces=3;scene.cycles.diffuse_bounces=1;scene.cycles.glossy_bounces=1;scene.cycles.seed=19
scene.render.resolution_x=scene.render.resolution_y=SIZE;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.image_settings.color_depth='8';scene.render.image_settings.compression=25
scene.view_settings.view_transform='Standard';scene.world.color=(.3,.3,.3)
bpy.ops.object.camera_add(location=(0,0,9));scene.camera=bpy.context.object;scene.camera.data.type='ORTHO';scene.camera.data.ortho_scale=6.4
bpy.ops.object.light_add(type='SUN',location=(-1,1,10))
light=bpy.context.object;light.data.energy=2.2;light.data.angle=.035
light.rotation_euler=Vector((.1,-.1,-1)).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
ground=bpy.context.object;ground.name='Ground shadow catcher';ground.is_shadow_catcher=True
def material(name,low,high):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;bs=n.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.43;bs.inputs['Coat Weight'].default_value=.12
    uv=n.new('ShaderNodeTexCoord');mapping=n.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(48,9,1);l.new(uv.outputs['UV'],mapping.inputs[0])
    noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1;noise.inputs['Detail'].default_value=3;l.new(mapping.outputs[0],noise.inputs['Vector'])
    ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].color=(low,low,low,1);ramp.color_ramp.elements[1].color=(high,high,high,1);l.new(noise.outputs['Fac'],ramp.inputs[0]);l.new(ramp.outputs[0],bs.inputs['Base Color'])
    bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.38;bump.inputs['Distance'].default_value=.035;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],bs.inputs['Normal']);return m
skin=material('Neutral textured tentacle skin',.09,.48);rim=material('Sucker rims',.18,.62);cavity=material('Sucker hollows',.025,.12)
# Body plus two rows of sculpted concave suckers. Keep one topology across poses.
suckers=[(i,angle) for i in range(8,61,2) for angle in (.85,2.25)]
def build(variant,frame):
    basis=spine(variant,frame);verts=[];uvs=[];faces=[];mats=[]
    for i,(p,t,n,b,r) in enumerate(basis):
        for j in range(SIDES):
            a=j/SIDES*math.tau;verts.append(tuple(p+r*(math.cos(a)*n+math.sin(a)*b)));uvs.append((i/(RINGS-1),j/SIDES))
    for i in range(RINGS-1):
        for j in range(SIDES):faces.append((i*SIDES+j,i*SIDES+(j+1)%SIDES,(i+1)*SIDES+(j+1)%SIDES,(i+1)*SIDES+j));mats.append(0)
    faces.append(tuple(reversed(range(SIDES))));mats.append(0)
    faces.append(tuple((RINGS-1)*SIDES+j for j in range(SIDES)));mats.append(0)
    for index,angle in suckers:
        p,t,n,b,r=basis[index];axis=math.cos(angle)*n+math.sin(angle)*b;side=axis.cross(t).normalized();center=p+axis*r*.96
        radius=r*.36;start=len(verts)
        # Cross-section rises at the lip and sinks into the concave center.
        for ring_index,(fraction,height) in enumerate([(1,0),(.86,.06),(.62,.09),(.36,.01),(0,-.035)]):
            for k in range(12):
                a=k/12*math.tau;verts.append(tuple(center+radius*fraction*(math.cos(a)*t+math.sin(a)*side)+axis*(height*r)));uvs.append((index/(RINGS-1),k/12))
        for j in range(4):
            for k in range(12):faces.append((start+j*12+k,start+j*12+(k+1)%12,start+(j+1)*12+(k+1)%12,start+(j+1)*12+k));mats.append(1 if j<2 else 2)
    return verts,uvs,faces,mats,basis
verts,uvs,faces,mats,_=build(0,0);mesh=bpy.data.meshes.new('Posed tentacle surface');mesh.from_pydata(verts,[],faces);mesh.update();obj=bpy.data.objects.new('Tentacle',mesh);scene.collection.objects.link(obj)
for m in [skin,rim,cavity]:mesh.materials.append(m)
for poly,mat in zip(mesh.polygons,mats):poly.material_index=mat;poly.use_smooth=True
uv=mesh.uv_layers.new(name='Stable skin coordinates')
for poly in mesh.polygons:
    for loop in poly.loop_indices:uv.data[loop].uv=uvs[mesh.loops[loop].vertex_index]
variants=range(8);frame_indices=range(FRAMES)
if '--sample' in args:variants=range(4);frame_indices=[0,12,24,36,48,60,72,84]
start_time=time.time();metrics={'frames':FRAMES,'variants':8,'size':SIZE,'source':'Fresh orthographic renders of a posed 3D mesh, no bitmap deformation','max_arc_length_error':0,'max_root_error':0,'motionChecks':[]}
for variant in variants:
    tips=[];min_center_z=1e9;centers=[]
    scene.camera.data.ortho_scale=CAMERA_SCALES[variant]
    folder=OUT/f'{variant:02d}';folder.mkdir(exist_ok=True)
    for frame in frame_indices:
        path=folder/f'{frame:03d}.png'
        verts,_,_,_,basis=build(variant,frame)
        length=sum((basis[i][0]-basis[i-1][0]).length for i in range(1,RINGS));metrics['max_arc_length_error']=max(metrics['max_arc_length_error'],abs(length-LENGTHS[variant]));metrics['max_root_error']=max(metrics['max_root_error'],(basis[0][0]-Vector((0,0,.04))).length)
        tips.append(basis[-1][0].copy());centers.append([list(b[0]) for b in basis]);min_center_z=min(min_center_z,min(b[0].z for b in basis))
        if '--metrics-only' in args or path.exists():continue
        mesh.vertices.foreach_set('co',[c for v in verts for c in v]);mesh.update()
        scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
        print(f'POSE {variant+1}/8 FRAME {frame+1}/{FRAMES} SECONDS {time.time()-start_time:.1f}',flush=True)
    angles=sorted(math.atan2(p.y,p.x)%math.tau for p in tips if math.hypot(p.x,p.y)>.6)
    gap=max([(angles[(i+1)%len(angles)]-angles[i])%math.tau for i in range(len(angles))]) if len(angles)>1 else math.tau
    metrics['motionChecks'].append({'variant':variant,'actions':[['overhead grasp'],['ground scouting'],['travelling vertical wave'],['whip crack','whip crack']][variant] if variant<4 else MOTIONS[variant],
       'bodyLength':LENGTHS[variant],'cameraScale':CAMERA_SCALES[variant],'minCenterHeight':min_center_z,
       'tipPositions':[list(p) for p in tips],'midpointHeights':[p[RINGS//2][2] for p in centers],'headingCoverageDegrees':360-math.degrees(gap),
       'minTipHeight':min(p.z for p in tips),'maxTipHeight':max(p.z for p in tips),
       'minTipReach':min(math.hypot(p.x,p.y) for p in tips),'maxTipReach':max(math.hypot(p.x,p.y) for p in tips)})
if '--sample' not in args:
    (OUT/'metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
print('DONE',time.time()-start_time,flush=True)
