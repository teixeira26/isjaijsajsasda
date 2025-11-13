// Script para recuperar el caso en publicCases (ES Module)
import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ubuntu';
const caseId = '6902087f13c7ecfbfe126705';
const workspaceId = '688ccb91f680bab52e403c98';

mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('✅ Conectado a MongoDB');
    
    const Workspace = mongoose.model('Workspace', new mongoose.Schema({}, { strict: false }), 'workspaces');
    
    // Agregar el caso a publicCases e importedCases
    const result = await Workspace.updateOne(
      { _id: new mongoose.Types.ObjectId(workspaceId) },
      { 
        $addToSet: { 
          publicCases: new mongoose.Types.ObjectId(caseId),
          importedCases: new mongoose.Types.ObjectId(caseId)
        },
        $pull: {
          pendingCases: new mongoose.Types.ObjectId(caseId)
        }
      }
    );
    
    console.log('\n📋 Resultado de actualización:');
    console.log('  - matchedCount:', result.matchedCount);
    console.log('  - modifiedCount:', result.modifiedCount);
    
    if (result.matchedCount > 0) {
      console.log('\n✅ Caso recuperado exitosamente en publicCases e importedCases');
      
      // Verificar el estado final
      const workspace = await Workspace.findById(workspaceId);
      const caseOid = new mongoose.Types.ObjectId(caseId);
      
      console.log('\n🏢 Estado final del workspace:');
      console.log('  - publicCases includes case:', workspace.publicCases?.some(id => id.equals(caseOid)));
      console.log('  - importedCases includes case:', workspace.importedCases?.some(id => id.equals(caseOid)));
      console.log('  - pendingCases includes case:', workspace.pendingCases?.some(id => id.equals(caseOid)));
    } else {
      console.log('\n❌ Workspace no encontrado');
    }
    
    await mongoose.disconnect();
    console.log('\n✅ Desconectado de MongoDB');
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });
