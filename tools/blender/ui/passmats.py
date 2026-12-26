# the two extra pictures the finish needs (organ.py, itemicons.py): which way each sample faces, and which part it is and how deep
def normal_mat():
    m = bpy.data.materials.new('nrm'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    g = nt.nodes.new('ShaderNodeNewGeometry'); vt = nt.nodes.new('ShaderNodeVectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from = 'WORLD'; vt.convert_to = 'CAMERA'; nt.links.new(g.outputs['Normal'], vt.inputs[0]); ma = nt.nodes.new('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'; ma.inputs[1].default_value = (0.5,) * 3; ma.inputs[2].default_value = (0.5,) * 3; nt.links.new(vt.outputs[0], ma.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(ma.outputs[0], e.inputs[0]); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
def index_mat(near=1150, far=1250):
    m = bpy.data.materials.new('idx'); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    oi = nt.nodes.new('ShaderNodeObjectInfo'); cb = nt.nodes.new('ShaderNodeCombineColor'); md = nt.nodes.new('ShaderNodeMath'); md.operation = 'MODULO'; md.inputs[1].default_value = 64; fl = nt.nodes.new('ShaderNodeMath'); fl.operation = 'DIVIDE'; fl.inputs[1].default_value = 64; ff = nt.nodes.new('ShaderNodeMath'); ff.operation = 'FLOOR'
    nt.links.new(oi.outputs['Object Index'], md.inputs[0]); nt.links.new(oi.outputs['Object Index'], fl.inputs[0]); nt.links.new(fl.outputs[0], ff.inputs[0])
    for src, sock in ((md, 0), (ff, 1)): dv = nt.nodes.new('ShaderNodeMath'); dv.operation = 'MULTIPLY_ADD'; dv.inputs[1].default_value = 4 / 255; dv.inputs[2].default_value = 1 / 255; nt.links.new(src.outputs[0], dv.inputs[0]); nt.links.new(dv.outputs[0], cb.inputs[sock])
    cd = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = near; mr.inputs['From Max'].default_value = far; nt.links.new(cd.outputs['View Z Depth'], mr.inputs[0]); nt.links.new(mr.outputs[0], cb.inputs[2])
    e = nt.nodes.new('ShaderNodeEmission'); nt.links.new(cb.outputs[0], e.inputs[0]); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
