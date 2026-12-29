"""Original stylized 3D landmark geometry for QUARTIER. Run with Blender --background --python city/art/model_landmarks.py.
Models are interpretive miniatures based on the sources in REFERENCES.md, not surveyed replicas.
"""
import bpy, math, os, sys
from mathutils import Vector
from pathlib import Path
OUT=Path(__file__).parent
COLORS={'stone':(.91,.84,.68,1),'side':(.55,.50,.40,1),'white':(.93,.92,.83,1),'roof':(.27,.22,.19,1),'copper':(.20,.42,.33,1),'glass':(.12,.43,.40,1),'glass2':(.28,.52,.48,1),'window':(.10,.16,.18,1),'gold':(.84,.68,.32,1),'blue':(.02,.25,.61,1),'red':(.65,.045,.033,1),'dark':(.14,.15,.16,1),'road':(.37,.38,.34,1),'park':(.35,.48,.28,1)}
def mat(key):
    m=bpy.data.materials.get(key) or bpy.data.materials.new(key);m.diffuse_color=COLORS[key];return m
def finish(ob,key,name=None):
    ob.data.materials.append(mat(key))
    if name:ob.name=name
    return ob
def cube(name,x,y,z,w,d,h,key,bevel=.025):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2));o=bpy.context.object;o.dimensions=(w,d,h);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel and min(w,d,h)>.055:
        b=o.modifiers.new('Edge highlights','BEVEL');b.width=bevel;b.segments=2;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return finish(o,key,name)
def mesh(name,vertices,faces,key):
    data=bpy.data.meshes.new(name);data.from_pydata(vertices,[],faces);data.update();o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return finish(o,key)
def gable(x,y,z,w,d,h,key='roof'):
    v=[(x-w/2,y-d/2,z),(x+w/2,y-d/2,z),(x,y-d/2,z+h),(x-w/2,y+d/2,z),(x+w/2,y+d/2,z),(x,y+d/2,z+h)]
    return mesh('Gabled roof',v,[(0,2,1),(3,4,5),(0,3,5,2),(2,5,4,1),(0,1,4,3)],key)
def cone(name,x,y,z,r1,r2,h,key,n=12):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=h,location=(x,y,z+h/2));return finish(bpy.context.object,key,name)
def sphere(name,x,y,z,r,key,scale=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18,ring_count=9,radius=r,location=(x,y,z));o=bpy.context.object;o.scale=scale;return finish(o,key,name)
def windows(x,y,z,w,d,h,cols,rows,key='window'):
    for j in range(rows):
        for i in range(cols):
            xx=x-w/2+(i+.5)*w/cols;zz=z+(j+.5)*h/rows
            cube('Front window',xx,y-d/2-.017,zz-.13,w/cols*.43,.045,.26,key,.012)
        for i in range(max(1,int(d/.50))):
            yy=y-d/2+(i+.5)*d/max(1,int(d/.50));zz=z+(j+.5)*h/rows
            cube('Side window',x+w/2+.014,yy,zz-.13,.04,.19,.26,key,.008)
def clock(x,y,z,r):
    bpy.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=.045,location=(x,y,z),rotation=(math.pi/2,0,0));finish(bpy.context.object,'gold','Clock face')
    cube('Hour hand',x+.05,y-.035,z-.01,r*.7,.025,.035,'dark',.01)
    cube('Minute hand',x,y-.036,z,r*.06,.025,r*.8,'dark',.01)
def tower(x,y,w,d,h,top,clocked=False):
    cube('Tower',x,y,.12,w,d,h,'stone');windows(x,y,.5,w,d,h-1,1,4)
    cube('Cornice',x,y,h-.08,w+.09,d+.09,.10,'white')
    if clocked:clock(x,y-d/2-.05,h*.82,w*.32)
    if top=='dome':
        cone('Octagonal cap',x,y,h,w*.63,w*.42,w*.52,'roof',8);sphere('Rounded cupola',x,y,h+w*.53,w*.38,'roof',scale=(1,1,.7));cone('Finial',x,y,h+w*.78,.035,0,.16,'gold')
    elif top=='spire':cone('Copper spire',x,y,h,w*.72,0,w*1.65,'copper',4)
    else:cone('Hipped roof',x,y,h,w*.72,w*.25,w*.46,'copper',4)
def church(kind):
    cube('Kirchenschiff',0,.45,.12,2.25,2.9,1.35,'stone');windows(0,.45,.38,2.25,2.9,1,4,2);gable(0,.45,1.47,2.38,3.05,.6)
    cube('Choir',0,2.0,.12,1.6,.65,1.15,'stone');gable(0,2.0,1.27,1.75,.78,.52)
    if kind=='grossmuenster':
        tower(-.73,-1.04,.82,.85,2.85,'dome');tower(.73,-1.04,.82,.85,2.85,'dome');cube('West entrance',0,-1.55,.12,.45,.08,.82,'window')
    elif kind=='fraumuenster':tower(-.83,-.95,.94,.90,2.65,'spire',True)
    else:tower(-.63,-.86,1.18,1.12,2.45,'hip',True);clock(-.63,-1.46,1.98,.46)
def tower_prime():
    cube('Lower green glass volume',-.20,0,.12,1.5,1.25,3.35,'glass')
    cube('Offset upper volume',.33,.18,.12,1.34,1.35,3.92,'glass2')
    for x,y,w,d,h in [(-.20,0,1.5,1.25,3.35),(.33,.18,1.34,1.35,3.92)]:
        for i in range(12):
            xx=x-w/2+i*w/11;cube('Glazing mullion',xx,y-d/2-.024,.14,.017,.025,h-.06,'dark',0)
        for i in range(36):
            zz=.15+i*(h-.12)/36;cube('Floor line',x,y-d/2-.024,zz,w,.025,.015,'dark',0)
            cube('Side floor line',x+w/2+.022,y,zz,.024,d,.015,'dark',0)
    cube('Roof plate',.33,.18,4.04,1.36,1.36,.06,'glass')
def arch_window(x,y,z,r,h):
    cube('Arch opening',x,y,z,r*2,.06,h,'window',.01)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=r,depth=.065,location=(x,y-.005,z+h),rotation=(math.pi/2,0,0));finish(bpy.context.object,'window','Round arch')
    cube('Window mullion',x,y-.04,z,.03,.03,h+r,'stone',.003)
    cube('Window crossbar',x,y-.05,z+h*.62,r*2,.03,.035,'stone',.003)
def railway_station():
    cube('Long station facade',0,0,.12,4.65,1.6,1.50,'stone')
    for x in [-1.78,-1.20,1.2,1.78]:arch_window(x,-.83,.36,.18,.68)
    cube('Entrance pavilion',0,-.17,.12,1.65,1.65,1.78,'white')
    for x in [-.48,0,.48]:arch_window(x,-1.02,.30,.20,1.05)
    cube('Cornice',0,-.17,1.81,1.82,1.82,.12,'stone');gable(0,-.17,1.93,1.86,1.83,.48,'roof');clock(0,-1.08,1.71,.13)
    cube('Platform hall',0,1.52,.12,3.4,2.2,1.10,'glass2')
    gable(0,1.52,1.22,3.55,2.35,.78,'roof')
    cube('Entrance steps',0,-1.28,.04,1.85,.52,.16,'side')
def opera():
    cube('Opera main block',0,.15,.12,3.65,2.45,1.44,'stone');windows(0,.15,.34,3.65,2.45,1.05,7,2)
    cube('Entrance pavilion',0,-.99,.12,2.20,.6,1.58,'white');cube('Entablature',0,-1,1.70,2.33,.76,.18,'stone')
    gable(0,-1,1.88,2.4,.74,.54,'roof')
    for x in [-.92,-.62,-.31,0,.31,.62,.92]:cone('Classical column',x,-1.34,.29,.065,.050,1.40,'white',12)
    for x in [-.60,0,.60]:arch_window(x,-1.32,.28,.19,.84)
    cube('Stairs',0,-1.49,.025,2.48,.67,.11,'side');cube('Stairs',0,-1.41,.13,2.34,.49,.10,'stone')
    gable(0,.19,1.59,3.72,2.42,.56,'roof')
    for x in [-.9,0,.9]:cube('Decorative roof element',x,-.96,1.99,.14,.14,.22,'gold')
def grand(kind):
    if kind=='hauptbahnhof':return railway_station()
    if kind=='opernhaus':return opera()
    cube('Main hall',0,0,.12,4.0,1.7,1.45,'stone');windows(0,0,.30,4,1.7,1.18,10,3)
    cube('Central pavilion',0,-.28,.12,1.55,1.62,1.78,'white');windows(0,-.28,.35,1.55,1.62,1.45,3,3)
    cube('Upper cornice',0,-.28,1.9,1.73,1.75,.12,'stone')
    for i in range(6):cone('Column',-.70+i*.28,-1.16,.23,.055,.045,1.29,'white',12)
    cube('Entry stairs',0,-1.35,.04,1.77,.7,.13,'side');cube('Entry stairs',0,-1.2,.17,1.77,.45,.12,'stone')
    if kind=='eth-zuerich':
        cube('Dome drum',0,-.1,2.03,1.1,1.05,.25,'stone');sphere('Central dome',0,-.1,2.28,.57,'copper',scale=(1,1,.83))
    else:
        gable(0,-.28,2.01,1.8,1.77,.46,'stone')
        if kind=='hauptbahnhof':clock(0,-1.18,1.72,.17)
        if kind=='opernhaus':cube('Roof ornament',0,-.28,2.33,.21,.28,.42,'gold')
def museum():
    cube('Museum north wing',0,.22,.12,3.6,1.55,1.3,'stone');windows(0,.22,.3,3.6,1.55,1.04,8,2);gable(0,.22,1.42,3.7,1.65,.56)
    tower(-1.40,-.30,.72,.76,2.1,'hip');tower(.15,.10,.86,.82,2.55,'hip');tower(1.45,-.37,.62,.65,1.95,'spire')
def vehicle(kind):
    isbus=kind=='stadtbus';ispoly=kind=='polybahn';isrigi=kind=='rigiblick'
    color='red' if ispoly else 'blue'
    if isrigi:
        # The 2025 Rigiblick is a rail funicular, not an aerial gondola.
        slope=.36
        cube('Level cabin',0,0,.53,2.2,.96,.99,'white',.085)
        cube('Blue lower belt',0,0,.53,2.23,.99,.24,'blue',.05)
        cube('Roof',0,0,1.52,2.15,.95,.09,'white',.055)
        cube('Theatre-inspired skylight',0,0,1.61,1.18,.57,.10,'glass2',.035)
        for side in [-1,1]:
            for x in [-.70,0,.70]:
                cube('Panoramic side window',x,side*.495,.92,.61,.028,.48,'window',.035)
            cube('Glazed door seam',.35,side*.512,.78,.025,.025,.64,'white',.005)
            cube('End windshield',side*1.113,0,.90,.035,.79,.48,'window',.045)
        # Horizontal floor on a wedge chassis above the inclined rails.
        x0,x1=-1.03,1.03
        z0,z1=.20-slope*1.03,.20+slope*1.03
        mesh('Inclined underframe',[(x0,-.38,z0),(x1,-.38,z1),(x1,-.38,.54),(x0,-.38,.54),(x0,.38,z0),(x1,.38,z1),(x1,.38,.54),(x0,.38,.54)],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)],'blue')
        for y in [-.31,.31]:
            rail=cube('Inclined rail',0,y,.0,3.5,.045,.045,'dark');rail.location.z=.05;rail.rotation_euler.y=-math.atan(slope)
            for x in [-.75,.75]:
                bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.12,depth=.10,location=(x,y,.16+x*slope),rotation=(math.pi/2,0,0));finish(bpy.context.object,'dark','Rail wheel')
        for x in [-1.45,-.96,-.48,0,.48,.96,1.45]:
            sleeper=cube('Rail sleeper',x,0,.0,.12,.86,.075,'side',.01);sleeper.location.z=x*slope-.015;sleeper.rotation_euler.y=-math.atan(slope)
        return
    n=1 if ispoly else 2 if isbus else 4;w=1.4 if ispoly else 1.25 if isbus else .85
    for i in range(n):
        x=(i-(n-1)/2)*(w+.08)
        cube('Coach',x,0,.18,w,.78,.84,'white' if not ispoly else 'red',.065)
        cube('Colour belt',x,0,.24,w+.025,.80,.24,color,.035)
        cube('Roof',x,0,1.02,w,.75,.10,'white',.045)
        for j in range(2 if not ispoly else 3):
            wx=x-w/2+(j+.5)*w/(2 if not ispoly else 3)
            cube('Side window',wx,-.402,.61,w/(2 if not ispoly else 3)*.76,.035,.31,'window',.022)
            cube('Side window',wx,.402,.61,w/(2 if not ispoly else 3)*.76,.035,.31,'window',.022)
        if i==0 or i==n-1:
            cube('Front window',x+(-w/2-.02 if i==0 else w/2+.02),0,.63,.035,.65,.29,'window',.04)
        if i<n-1:cube('Joint',x+w/2+.04,0,.25,.08,.68,.70,'dark')
        for side in [-1,1]:
            bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.14,depth=.08,location=(x+side*w*.27,-.38,.17),rotation=(math.pi/2,0,0));finish(bpy.context.object,'dark','Wheel')
    if ispoly:
        for o in list(bpy.context.scene.objects):
            if o.type=='MESH':o.rotation_euler.y=-.12;o.location.z+=o.location.x*.12
    if not isbus:
        cube('Rail 1',0,-.31,.02,n*(w+.08)+.65,.045,.03,'dark');cube('Rail 2',0,.31,.02,n*(w+.08)+.65,.045,.03,'dark')
        if not ispoly:cone('Pantograph base',0,0,1.10,.08,.04,.25,'dark',4)
def setup():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def output(name):
    meshobjs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshobjs:o.select_set(True)
    bpy.context.view_layer.objects.active=meshobjs[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/'models'/f'{name}.glb'),export_format='GLB',use_selection=True,export_apply=True)
    corners=[o.matrix_world@Vector(v) for o in meshobjs for v in o.bound_box]
    mn=Vector([min(v[i] for v in corners) for i in range(3)]);mx=Vector([max(v[i] for v in corners) for i in range(3)]);mid=(mn+mx)/2;span=max(mx-mn)
    bpy.ops.object.camera_add(location=mid+Vector((6,-9,6))*span/4);cam=bpy.context.object;cam.rotation_euler=(mid-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';bpy.context.view_layer.update(); view=cam.matrix_world.inverted(); projected=[view@v for v in corners]; px=[v.x for v in projected];py=[v.y for v in projected];cam.data.ortho_scale=max(max(px)-min(px),(max(py)-min(py))*480/360)*1.16;cam.location+=cam.matrix_world.to_quaternion()@Vector(((max(px)+min(px))/2,(max(py)+min(py))/2,0))
    scene=bpy.context.scene;scene.camera=cam;scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.light='STUDIO';scene.view_settings.view_transform='Standard';scene.display.shading.studiolight_rotate_z=.6;scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True;scene.display.shading.cavity_type='BOTH';scene.render.film_transparent=True;scene.render.resolution_x=480;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.filepath=str(OUT/'previews'/f'{name}.png');bpy.ops.render.render(write_still=True)
for name in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['grossmuenster','fraumuenster','st-peter','prime-tower','eth-zuerich','opernhaus','hauptbahnhof','landesmuseum','tram','polybahn','rigiblick','stadtbus']):
    setup()
    if name in ['grossmuenster','fraumuenster','st-peter']:church(name)
    elif name=='prime-tower':tower_prime()
    elif name in ['eth-zuerich','opernhaus','hauptbahnhof']:grand(name)
    elif name=='landesmuseum':museum()
    else:vehicle(name)
    output(name)
