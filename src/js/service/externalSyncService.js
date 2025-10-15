/**
 * External Sync Service
 * 
 * Serviço responsável por receber mensagens do Grid Plus (editor externo)
 * via postMessage API e sincronizar dados com o AsTeRICS Grid.
 * 
 * @module externalSyncService
 */

import $ from '../externals/jquery.js';
import { dataService } from './data/dataService.js';
import { GridData } from '../model/GridData.js';
import { Router } from '../router.js';
import { constants } from '../util/constants.js';

let externalSyncService = {};

let _isReady = false; // Flag para indicar se serviço está pronto
let _initCheckInterval = null; // Intervalo para verificar inicialização
let _isUserLoggedIn = false; // Flag para indicar se usuário está logado

/**
 * Inicializa o serviço de sincronização externa.
 * Adiciona listener para mensagens do tipo postMessage vindas do Grid Plus.
 */
externalSyncService.init = function() {
    window.addEventListener('message', handleMessage);
    log.info('🔄 ExternalSyncService: Listening for messages from Grid Plus');
    
    // Estratégia: Verificar periodicamente se DB está pronto E se usuário está logado
    // Testamos se conseguimos buscar metadata (requer encryptionService inicializado + usuário logado)
    let checkAttempts = 0;
    const maxAttempts = 40; // 40 * 500ms = 20 segundos max
    
    _initCheckInterval = setInterval(async () => {
        checkAttempts++;
        
        try {
            // Tentar acessar dataService - se funcionar, está pronto
            const metadata = await dataService.getMetadata();
            
            if (metadata && metadata.username) {
                // Sucesso: DB pronto E usuário logado
                _isReady = true;
                _isUserLoggedIn = true;
                clearInterval(_initCheckInterval);
                
                log.info('✅ ExternalSyncService: DB ready, user logged in:', metadata.username);
                log.info('✅ ExternalSyncService: Accepting sync requests');
                
                // Notificar Grid Plus que estamos prontos
                sendResponse('READY', { 
                    message: 'AsTeRICS Grid is ready to receive data',
                    username: metadata.username,
                    timestamp: Date.now()
                });
            } else if (metadata && !metadata.username) {
                // DB pronto mas usuário não logado
                log.warn('⚠️ ExternalSyncService: DB ready but user not logged in');
                
                if (checkAttempts >= maxAttempts) {
                    clearInterval(_initCheckInterval);
                    log.error('❌ ExternalSyncService: Timeout waiting for user login');
                    
                    sendResponse('NOT_READY', {
                        error: 'User not logged in. Please log in to AsTeRICS Grid.',
                        requiresLogin: true
                    });
                }
            }
        } catch (error) {
            // Ainda não está pronto, continuar tentando
            if (checkAttempts % 4 === 0) { // Log a cada 2 segundos (4 * 500ms)
                log.debug('⏳ ExternalSyncService: Waiting for initialization... (attempt', checkAttempts, '/', maxAttempts, ')');
            }
            
            if (checkAttempts >= maxAttempts) {
                clearInterval(_initCheckInterval);
                log.error('❌ ExternalSyncService: Timeout during initialization');
                
                sendResponse('NOT_READY', {
                    error: 'AsTeRICS Grid failed to initialize. Please refresh the page.',
                    requiresLogin: false
                });
            }
        }
    }, 500); // Verificar a cada 500ms
};

/**
 * Handler principal de mensagens recebidas via postMessage.
 * Valida a origem e delega para handlers específicos baseado na action.
 * 
 * @param {MessageEvent} event - Evento de mensagem do postMessage API
 */
async function handleMessage(event) {
    // Filtro inicial: Ignorar mensagens sem data estruturado
    if (!event.data || typeof event.data !== 'object') {
        return; // Mensagem inválida, ignorar silenciosamente
    }
    
    const { type, action, payload } = event.data;
    
    // Filtro: Ignorar mensagens sem type
    if (!type) {
        return; // Mensagem sem tipo, ignorar silenciosamente
    }
    
    // Debug: Log de mensagens válidas
    log.debug('📨 ExternalSync: Mensagem válida recebida:', {
        origin: event.origin,
        type: type,
        action: action,
        source: event.source === window.parent ? 'parent' : event.source === window ? 'self' : 'other'
    });
    
    // SEGURANÇA: Validar origem da mensagem
    // Apenas aceita mensagens do Grid Plus (localhost:3000)
    if (event.origin !== 'http://localhost:3000') {
        // Ignorar silenciosamente mensagens internas do AsTeRICS ou de extensões
        if (event.origin === window.location.origin) {
            return; // Mensagem interna, ignorar
        }
        log.warn('❌ ExternalSync: Message from untrusted origin:', event.origin);
        return;
    }
    
    // Filtrar apenas mensagens do tipo GRID_PLUS_UPDATE
    if (type !== 'GRID_PLUS_UPDATE') {
        log.debug('⏭️ ExternalSync: Mensagem ignorada (type diferente):', type);
        return;
    }
    
    log.info('📥 ExternalSync: Received message from Grid Plus:', action);
    
    // Verificar se serviço está pronto (DB inicializado E usuário logado)
    if (!_isReady || !_isUserLoggedIn) {
        log.warn('⚠️ ExternalSync: Service not ready yet, ignoring request:', action);
        
        const errorMessage = !_isUserLoggedIn 
            ? 'Please log in to AsTeRICS Grid first.' 
            : 'AsTeRICS Grid is still initializing. Please wait.';
        
        sendResponse('NOT_READY', { 
            error: errorMessage,
            action: action,
            requiresLogin: !_isUserLoggedIn
        });
        return;
    }
    
    // Delegar para handler específico baseado na action
    try {
        switch(action) {
            case 'SAVE_GRID':
                await handleSaveGrid(payload.gridData);
                break;
                
            case 'NAVIGATE_TO_GRID':
                await handleNavigateToGrid(payload.gridId);
                break;
                
            case 'DELETE_ELEMENT':
                await handleDeleteElement(payload.gridId, payload.elementId);
                break;
                
            default:
                log.warn('⚠️ ExternalSync: Unknown action:', action);
        }
    } catch (error) {
        log.error('❌ ExternalSync: Error handling message:', error);
        sendResponse('ERROR', { 
            action: action,
            error: error.message 
        });
    }
}

/**
 * Função auxiliar para navegar para um grid com retry em caso de falha.
 * Útil para lidar com problemas de inicialização assíncrona.
 * 
 * @param {string} gridId - ID do grid para navegar
 * @param {number} maxRetries - Número máximo de tentativas (padrão: 3)
 * @param {number} delayMs - Delay entre tentativas em ms (padrão: 500)
 */
function navigateToGridWithRetry(gridId, maxRetries = 3, delayMs = 500) {
    let attempt = 0;
    
    const tryNavigate = async () => {
        attempt++;
        
        try {
            log.info(`🧭 ExternalSync: Navigating to grid (attempt ${attempt}/${maxRetries}):`, gridId);
            
            // Verificar se o grid existe antes de tentar navegar
            const grid = await dataService.getGrid(gridId);
            if (!grid) {
                log.error('❌ ExternalSync: Grid not found for navigation:', gridId);
                return;
            }
            
            log.debug('📊 ExternalSync: Grid found, attempting navigation...');
            
            // Tentar navegar - Router.toGrid() NÃO retorna Promise, apenas executa
            // Por isso NÃO usamos await aqui
            Router.toGrid(gridId);
            
            // Dar um tempo para navegação completar e verificar se funcionou
            setTimeout(() => {
                // Se chegou aqui sem erro, consideramos sucesso
                log.info('✅ ExternalSync: Navigation initiated successfully:', gridId);
            }, 100);
            
        } catch (error) {
            log.warn(`⚠️ ExternalSync: Navigation attempt ${attempt} failed:`, error.message);
            
            // Se ainda há tentativas restantes, tentar novamente
            if (attempt < maxRetries) {
                log.debug(`🔄 ExternalSync: Retrying navigation in ${delayMs}ms...`);
                setTimeout(tryNavigate, delayMs);
            } else {
                log.error('❌ ExternalSync: Navigation failed after', maxRetries, 'attempts');
                log.error('Error details:', error);
                
                // Enviar notificação de erro opcional (não bloqueia o salvamento)
                sendResponse('NAVIGATION_WARNING', {
                    gridId: gridId,
                    message: 'Grid saved successfully but navigation failed. Grid is available in AsTeRICS.',
                    error: error.message
                });
            }
        }
    };
    
    // Iniciar primeira tentativa após delay inicial
    setTimeout(tryNavigate, delayMs);
}

/**
 * Handler para salvar/atualizar um grid.
 * Verifica se o grid já existe para decidir entre criar novo ou atualizar existente.
 * Após salvar, navega automaticamente para o grid atualizado.
 * 
 * @param {Object} gridData - Dados do grid no formato GridData
 */
async function handleSaveGrid(gridData) {
    try {
        log.info('💾 ExternalSync: Saving grid:', gridData.id);
        
        // Validação: Verificar se dados são válidos
        if (!gridData || !gridData.id) {
            throw new Error('Invalid grid data: missing id');
        }
        
        if (!gridData.gridElements || !Array.isArray(gridData.gridElements)) {
            log.warn('⚠️ ExternalSync: Grid has no elements, creating empty grid');
            gridData.gridElements = [];
        }
        
        // Verificar se grid já existe no banco
        let existingGrid = null;
        try {
            existingGrid = await dataService.getGrid(gridData.id);
        } catch (error) {
            log.debug('Grid não existe ainda, será criado:', gridData.id);
        }
        
        if (existingGrid) {
            // Atualizar grid existente
            log.info('📝 ExternalSync: Updating existing grid:', gridData.id);
            
            // Manter metadata existente importante
            gridData._id = existingGrid._id;
            gridData._rev = existingGrid._rev;
            
            await dataService.updateGrid(gridData.id, gridData);
        } else {
            // Criar novo grid
            log.info('✨ ExternalSync: Creating new grid:', gridData.id);
            const newGrid = new GridData(gridData);
            await dataService.saveGrid(newGrid);
        }
        
        // Enviar resposta de sucesso IMEDIATAMENTE após salvar
        sendResponse('SAVE_GRID_SUCCESS', { 
            gridId: gridData.id,
            timestamp: Date.now(),
            elementsCount: gridData.gridElements.length
        });
        
        log.info('✅ ExternalSync: Grid saved successfully:', gridData.id);
        
        // Disparar evento interno para outros componentes reagirem
        $(document).trigger(constants.EVENT_DB_DATAMODEL_UPDATE, [[gridData.id], [gridData], []]);
        
        // Navegar para o grid atualizado com retry robusto
        // IMPORTANTE: Sempre tentar navegar, independente de visibilidade
        // Isso garante que o grid correto seja exibido no iframe
        navigateToGridWithRetry(gridData.id, 3); // 3 tentativas
        
    } catch (error) {
        log.error('❌ ExternalSync: Error saving grid:', error);
        log.error('Stack trace:', error.stack);
        sendResponse('SAVE_GRID_ERROR', { 
            error: error.message,
            stack: error.stack,
            gridId: gridData?.id || 'unknown'
        });
    }
}

/**
 * Handler para navegar para um grid específico.
 * 
 * @param {string} gridId - ID do grid para navegar
 */
async function handleNavigateToGrid(gridId) {
    try {
        log.info('🧭 ExternalSync: Navigating to grid:', gridId);
        
        // Verificar se grid existe
        const grid = await dataService.getGrid(gridId);
        if (!grid) {
            throw new Error(`Grid not found: ${gridId}`);
        }
        
        Router.toGrid(gridId);
        
        sendResponse('NAVIGATE_TO_GRID_SUCCESS', { 
            gridId: gridId 
        });
        
    } catch (error) {
        log.error('❌ ExternalSync: Error navigating to grid:', error);
        sendResponse('NAVIGATE_TO_GRID_ERROR', { 
            error: error.message,
            gridId: gridId
        });
    }
}

/**
 * Handler para deletar um elemento específico de um grid.
 * 
 * @param {string} gridId - ID do grid
 * @param {string} elementId - ID do elemento a ser deletado
 */
async function handleDeleteElement(gridId, elementId) {
    try {
        log.info('🗑️ ExternalSync: Deleting element:', elementId, 'from grid:', gridId);
        
        // Buscar grid
        const grid = await dataService.getGrid(gridId);
        if (!grid) {
            throw new Error(`Grid not found: ${gridId}`);
        }
        
        // Filtrar elemento
        const originalLength = grid.gridElements.length;
        grid.gridElements = grid.gridElements.filter(el => el.id !== elementId);
        
        if (grid.gridElements.length === originalLength) {
            log.warn('⚠️ ExternalSync: Element not found:', elementId);
        }
        
        // Salvar grid atualizado
        await dataService.saveGrid(grid);
        
        // Recarregar grid se estiver visualizando ele
        Router.toGrid(gridId);
        
        sendResponse('DELETE_ELEMENT_SUCCESS', { 
            gridId: gridId,
            elementId: elementId
        });
        
        log.info('✅ ExternalSync: Element deleted successfully');
        
    } catch (error) {
        log.error('❌ ExternalSync: Error deleting element:', error);
        sendResponse('DELETE_ELEMENT_ERROR', { 
            error: error.message,
            gridId: gridId,
            elementId: elementId
        });
    }
}

/**
 * Envia resposta para o Grid Plus via postMessage.
 * 
 * @param {string} action - Action da resposta (ex: SAVE_GRID_SUCCESS)
 * @param {Object} payload - Dados da resposta
 */
function sendResponse(action, payload) {
    try {
        const message = {
            type: 'ASTERICS_RESPONSE',
            action: action,
            payload: payload,
            timestamp: Date.now()
        };
        
        window.parent.postMessage(message, 'http://localhost:3000');
        
        log.debug('📤 ExternalSync: Sent response:', action);
    } catch (error) {
        log.error('❌ ExternalSync: Error sending response:', error);
    }
}

export { externalSyncService };
