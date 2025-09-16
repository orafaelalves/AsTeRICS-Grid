<template>
    <div class="overflow-content">
        <header-icon full-header="true"></header-icon>
        <div class="srow content spaced" @keyup.enter="loginPlain(user, password)">
            <div class="eleven columns offset-by-one">
                <!-- Header Visual do Card -->
                <div class="login-header">
                    <h3>{{ $t('login') }}</h3>
                    <p>Welcome to AsTeRICS Grid</p>
                </div>
                
                <!-- Área do Formulário -->
                <div class="login-form-area">
                <div v-show="allUsersList.length > 0">
                    <div class="srow">
                        <div class="eleven columns">
                            <div class="srow saved-user" v-for="username in allUsersList" style="margin-bottom: 0">
                                <div :class="username === activeUser ? 'loggedIn' : ''">
                                    <div class="four columns" style="margin-bottom: 0.5em">
                                    <span style="margin-right: 0.6em">
                                        <span class="fa-stack" v-if="savedLocalUsers.includes(username)" :title="'LABEL_USER_LOCAL' | translate">
                                            <i class="fas fa-user fa-2x" ></i>
                                        </span>
                                        <span class="fa-stack" v-if="savedOnlineUsers.includes(username)" :title="'LABEL_USER_CLOUD' | translate">
                                            <i class="fas fa-user fa-stack-2x"></i>
                                            <i class="fas fa-cloud fa-1x" style="position: absolute; top: 20px; left: 20px; color: dodgerblue"></i>
                                        </span>
                                        <span class="fa-stack" v-if="!savedOnlineUsers.includes(username) && !savedLocalUsers.includes(username)" :title="'LABEL_USER_ONLINE' | translate">
                                            <i class="fas fa-user fa-stack-2x"></i>
                                            <i class="fas fa-globe fa-1x" style="position: absolute; top: 20px; left: 20px; color: dodgerblue"></i>
                                        </span>
                                    </span>
                                        <strong >{{username}}</strong>
                                        <em v-show="username === activeUser">{{ $t('activeBracket') }}</em>
                                    </div>
                                    <button class="four columns" @click="loginStored(username)" v-show="hasValidMajorModelVersion(username)">
                                        <span>{{ $t('open') }}</span>
                                        <i class="fas fa-sign-in-alt" v-show="loginTryUser !== username"></i>
                                        <i class="fas fa-spinner fa-spin" v-show="loginSuccess == undefined && loginTryUser === username"></i>
                                        <i style="color: red" class="fas fa-times" v-show="loginSuccess == false && loginTryUser === username"/>
                                        <i style="color: green" class="fas fa-check" v-show="loginSuccess == true && loginTryUser === username"/>
                                    </button>
                                    <button class="four columns" @click="removeStoredUser(username)" v-show="hasValidMajorModelVersion(username)">
                                        <span v-show="!savedLocalUsers.includes(username)">
                                            <span>{{ $t('logout') }}</span> <i class="fas fa-user-times"></i>
                                        </span>
                                            <span v-show="savedLocalUsers.includes(username)">
                                            <span>{{ $t('delete') }}</span> <i class="fas fa-trash"></i>
                                        </span>
                                    </button>
                                    <div class="eight columns" v-show="!hasValidMajorModelVersion(username)">
                                        <div>
                                            <i class="fas fa-exclamation-triangle"></i> <span>{{ $t('incompatibleDataModelVersion') }}</span>
                                        </div>
                                        <div>
                                            <i18n path="changeToLatestToOpen" tag="span">
                                                <template v-slot:latestLink>
                                                    <a href="https://grid.asterics.eu/latest/#login">grid.asterics.eu/latest</a>
                                                </template>
                                            </i18n>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="srow">
                        <form autocomplete="on" class="eleven columns saved-user" onsubmit="event.preventDefault()">
                            <div class="srow">
                                <strong>{{ $t('loginWithOtherUser') }}</strong>
                            </div>
                            <div class="srow">
                                <label for="inputUser" class="two columns"><span>{{ $t('username') }}</span></label>
                                <div class="input-group four columns">
                                    <i class="fas fa-user input-icon"></i>
                                    <input type="text" name="username" v-model="user" id="inputUser" autocomplete="username"/>
                                </div>
                                <button type="button" v-if="savedUsers.includes(user) && hasValidMajorModelVersion(user)" class="four columns" @click="loginStored(user)">
                                    <span>{{ $t('open') }}</span> <i class="fas fa-sign-in-alt"></i>
                                </button>
                            </div>
                            <div class="srow" v-show="!savedUsers.includes(user)">
                                <label for="inputPassword" class="two columns"><span>{{ $t('password') }}</span></label>
                                <div class="input-password-wrapper four columns">
                                    <div class="input-group">
                                        <i class="fas fa-lock input-icon"></i>
                                        <input :type="showPassword ? 'text' : 'password'" v-model="password" id="inputPassword" autocomplete="current-password"/>
                                        <button type="button" class="show-password-btn" @click="showPassword = !showPassword" :aria-label="showPassword ? $t('hidePassword') : $t('showPassword')">
                                            <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="srow" v-show="!savedUsers.includes(user)">
                                <div class="four columns offset-by-two" style="margin-bottom: 1.0em">
                                    <input type="checkbox" checked v-model="remember" id="inputRemember"/>
                                    <label for="inputRemember"><span>{{ $t('rememberThisUserAndMakeItAvailableForOfflineUse') }}</span></label>
                                </div>
                                <button type="button" @click="loginPlain(user, password)" :disabled="!user || !password" class="five columns offset-by-one">
                                    <span>{{ $t('login') }}</span>
                                    <span>
                                        <i class="fas fa-spinner fa-spin" v-show="loginSuccess === undefined && loginTryUser === user"/>
                                        <i style="color: red" class="fas fa-times" v-show="loginSuccess == false && loginTryUser === user"/>
                                        <i style="color: green" class="fas fa-check" v-show="loginSuccess == true && loginTryUser === user"/>
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
                <div v-show="allUsersList.length == 0">
                    <form autocomplete="on" onsubmit="event.preventDefault()">
                        <div class="srow">
                            <label for="inputUser2" class="one column"><span class="desktop-right">{{ $t('username') }}</span></label>
                            <div class="input-group four columns">
                                <i class="fas fa-user input-icon"></i>
                                <input type="text" name="username" v-model="user" id="inputUser2" autocomplete="username"/>
                            </div>
                        </div>
                        <div class="srow">
                            <label for="inputPassword2" class="one column"><span class="desktop-right">{{ $t('password') }}</span></label>
                            <div class="input-password-wrapper four columns">
                                <div class="input-group">
                                    <i class="fas fa-lock input-icon"></i>
                                    <input :type="showPassword ? 'text' : 'password'" v-model="password" id="inputPassword2" autocomplete="current-password"/>
                                    <button type="button" class="show-password-btn" @click="showPassword = !showPassword" :aria-label="showPassword ? $t('hidePassword') : $t('showPassword')">
                                        <i :class="showPassword ? 'fas fa-eye-slash' : 'fas fa-eye'"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div class="srow">
                            <div class="four columns offset-by-one">
                                <input type="checkbox" checked v-model="remember" id="inputRemember2"/>
                                <label for="inputRemember2"><span>{{ $t('rememberThisUserAndMakeItAvailableForOfflineUse') }}</span></label>
                                <br/>
                                <span class="fa fa-info-circle"/> <span>{{ $t('doNotCheckForAOnetimeLoginOnForeign') }}</span>
                            </div>
                        </div>
                    </form>
                    <div class="srow">
                        <button @click="loginPlain(user, password)" :disabled="!user || !password" class="four columns offset-by-one">{{ $t('login') }}</button>
                    </div>
                    <div class="srow">
                        <div class="four columns offset-by-one">
                            <div v-show="loginSuccess === undefined">
                                <span>{{ $t('loggingIn') }}</span> <i class="fas fa-spinner fa-spin"/>
                            </div>
                            <div v-show="loginSuccess === false">
                                <i style="color: red" class="fas fa-times"/>
                                <span>{{loginErrorCode | translate}}</span>
                            </div>
                            <div v-show="loginSuccess === true">
                                <span>{{ $t('loginSuccessful') }}</span> <i style="color: green" class="fas fa-check"/>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="srow">
                    <div class="twelve columns info-section">
                        <span v-show="allUsersList.length === 0">{{ $t('noAccount') }}</span>
                        <span v-show="allUsersList.length > 0">{{ $t('addNewAccount') }}</span>
                        <a href="#register">{{ $t('registernow') }}</a>
                        <div v-show="allUsersList.length === 0">
                            <span>{{ $t('astericsGridIsFreeAndAllYouNeedToRegister') }}</span>
                        </div>
                    </div>
                </div>
                <div class="srow">
                    <div class="twelve columns info-section">
                        <span>{{ $t('wantToCreateAnOfflineonlyUser') }}</span>
                        <a href="#add">{{ $t('addOfflineUser') }}</a>
                    </div>
                </div>
                <div style="margin-top: 4em">
                    <accordion :acc-label="$t('advancedOptions')" acc-background-color="white">
                        <button class="btn-danger" @click="deleteOnlineUser(activeUser)" :disabled="!activeUser || !savedOnlineUsers.includes(activeUser)">
                            <span class="fas fa-trash"></span>
                            <span>{{ $t('deleteOnlineUser') }}</span>
                        </button>
                    </accordion>
                </div>
                </div> <!-- Fecha login-form-area -->
            </div>
        </div>
        <div class="bottom-spacer"></div>
    </div>
</template>

<script>
    import {i18nService} from "../../js/service/i18nService";
    import {loginService} from './../../js/service/loginService.js';
    import {databaseService} from "../../js/service/data/databaseService";
    import {localStorageService} from "../../js/service/data/localStorageService";
    import {Router} from "../../js/router";
    import HeaderIcon from '../../vue-components/components/headerIcon.vue'
    import {modelUtil} from "../../js/util/modelUtil";
    import $ from '../../js/externals/jquery';
    import { constants } from '../../js/util/constants';
    import Accordion from '../components/accordion.vue';
    import { MainVue } from '../../js/vue/mainVue';

    export default {
        components: { Accordion, HeaderIcon},
        props: [],
        data() {
            return {
                user: null,
                password: null,
                remember: true,
                loginTryUser: null,
                loginSuccess: null,
                loginErrorCode: null,
                savedUsers: [],
                savedOnlineUsers: [],
                savedLocalUsers: [],
                allUsersList: [],
                activeUser: null,
                showPassword: false
            }
        },
        methods: {
            toMain() {
                Router.toMain();
            },
            loginPlain(user, password) {
                let thiz = this;
                if (this.savedUsers.includes(user)) {
                    thiz.loginStored(user);
                    return;
                }
                if (!user || !password) {
                    return;
                }
                thiz.loginTryUser = user;
                thiz.loginSuccess = undefined;
                thiz.loginErrorCode = '';
                loginService.loginPlainPassword(user, password, this.remember).then(() => {
                    thiz.loginSuccess = true;
                    Router.toMain();
                }).catch((reason) => {
                    thiz.loginSuccess = false;
                    thiz.loginErrorCode = reason;
                });
            },
            loginStored(user) {
                let thiz = this;
                if (!user || (!thiz.savedUsers.includes(user) && loginService.getLoggedInUsername() !== user)) {
                    return;
                }
                thiz.loginSuccess = undefined;
                thiz.loginTryUser = user;
                thiz.loginErrorCode = '';
                loginService.loginStoredUser(user).then(() => {
                    thiz.loginSuccess = true;
                }).catch(reason => {
                    thiz.loginSuccess = false;
                    thiz.loginErrorCode = reason;
                });
            },
            removeStoredUser(user) {
                let localSettings = localStorageService.getUserSettings(user);
                if (!(this.savedOnlineUsers.includes(user) || this.savedLocalUsers.includes(user))) {
                    loginService.logout();
                } else {
                    let messageKey = this.savedOnlineUsers.includes(user) ? 'CONFIRM_REMOVE_USER' : 'CONFIRM_REMOVE_USER_LOCAL';
                    if (!confirm(i18nService.t(messageKey, user))) {
                        return;
                    }
                    localStorageService.removeLocalUser(user);
                    if (loginService.getLoggedInUsername() === user) {
                        loginService.logout();
                    }
                    databaseService.deleteDatabase(user);
                }
                this.updateUserLists();
                $(document).trigger(constants.EVENT_USER_DELETED, [user, localSettings]);
            },
            async deleteOnlineUser(user) {
                let givenPassword = prompt(i18nService.t('CONFIRM_DELETE_USER_ONLINE', user));
                if (givenPassword === null) {
                    return;
                }
                let deleteStatus = await loginService.deleteOnlineUser(user, givenPassword);
                if (deleteStatus === loginService.DELETE_SUCCESS) {
                    let localSettings = localStorageService.getUserSettings(user);
                    localStorageService.removeLocalUser(user);
                    databaseService.deleteDatabase(user);
                    loginService.logout();
                    this.activeUser = null;
                    this.updateUserLists();
                    $(document).trigger(constants.EVENT_USER_DELETED, [user, localSettings]);
                    MainVue.setTooltip(i18nService.t('successRemovedOnlineUser', user), {
                        msgType: "success"
                    });
                } else if (deleteStatus === loginService.DELETE_FAILED_WRONG_PASSWORD) {
                    MainVue.setTooltip(i18nService.t('errorRemovingOnlineUserWrongPass', user), {
                        msgType: "warn"
                    });
                } else {
                    MainVue.setTooltip(i18nService.t('errorRemovingOnlineUser', user), {
                        msgType: "warn"
                    });
                }
            },
            updateUserLists() {
                this.allUsersList = localStorageService.getSavedUsers(this.activeUser);
                this.savedUsers = localStorageService.getSavedUsers(this.activeUser);
                this.savedOnlineUsers = localStorageService.getSavedOnlineUsers();
                this.savedLocalUsers = localStorageService.getSavedLocalUsers();
            },
            hasValidMajorModelVersion(user) {
                return localStorageService.getUserMajorModelVersion(user) <= modelUtil.getLatestModelVersion().major;
            }
        },
        mounted() {
            let currentlyLoggedInUser = loginService.getLoggedInUsername();
            this.activeUser = localStorageService.getAutologinUser() || currentlyLoggedInUser;
            this.savedUsers = localStorageService.getSavedUsers(this.activeUser);
            this.allUsersList = localStorageService.getSavedUsers(this.activeUser);
            this.savedOnlineUsers = localStorageService.getSavedOnlineUsers();
            this.savedLocalUsers = localStorageService.getSavedLocalUsers();
            if (currentlyLoggedInUser && !this.allUsersList.includes(currentlyLoggedInUser)) {
                this.allUsersList.unshift(currentlyLoggedInUser);
            }
            this.user = this.allUsersList && this.allUsersList.length > 0 ? null : localStorageService.getLastActiveUser();
            if (this.user) {
                document.getElementById('inputPassword2').focus();
            }
        }
    }
</script>

<style scoped>
    /* Layout Principal - Inspirado na Referência Visual */
    .content {
        display: flex;
        flex-direction: column;
        flex: 1 0 auto;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        min-height: 100vh;
        padding: 2rem 1rem;
        position: relative;
        overflow: hidden;
    }

    /* Elementos Decorativos Flutuantes */
    .content::before {
        content: '';
        position: absolute;
        top: 10%;
        left: 10%;
        width: 4px;
        height: 4px;
        background: rgba(255, 255, 255, 0.6);
        border-radius: 50%;
        box-shadow: 
            20px 30px rgba(255, 255, 255, 0.4),
            40px 70px rgba(255, 255, 255, 0.3),
            90px 40px rgba(255, 255, 255, 0.5),
            130px 80px rgba(255, 255, 255, 0.4),
            160px 30px rgba(255, 255, 255, 0.6);
    }

    .content::after {
        content: '';
        position: absolute;
        top: 60%;
        right: 15%;
        width: 3px;
        height: 3px;
        background: rgba(255, 255, 255, 0.4);
        border-radius: 50%;
        box-shadow: 
            -30px -20px rgba(255, 255, 255, 0.3),
            -60px 10px rgba(255, 255, 255, 0.5),
            -90px -30px rgba(255, 255, 255, 0.4),
            -120px 20px rgba(255, 255, 255, 0.6);
    }

    /* Título Principal */
    h2 {
        text-align: center;
        color: #ffffff;
        font-weight: 300;
        font-size: 2.5rem;
        margin-bottom: 3rem;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
        letter-spacing: 1px;
    }

    /* Container Principal do Card */
    .eleven.columns.offset-by-one {
        max-width: 450px;
        margin: 0 auto;
        background: #ffffff;
        border-radius: 20px;
        overflow: hidden;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
        border: none;
        padding: 0;
        position: relative;
        z-index: 2;
    }

    /* Header do Card com Gradiente */
    .login-header {
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
        padding: 2rem;
        text-align: center;
        color: white;
        position: relative;
        overflow: hidden;
    }

    .login-header::before {
        content: '';
        position: absolute;
        top: -50%;
        left: -50%;
        width: 200%;
        height: 200%;
        background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") repeat;
        animation: float 20s linear infinite;
    }

    @keyframes float {
        0% { transform: translateY(0px); }
        100% { transform: translateY(-60px); }
    }

    .login-header h3 {
        margin: 0;
        font-size: 1.8rem;
        font-weight: 500;
        margin-bottom: 0.5rem;
        position: relative;
        z-index: 1;
    }

    .login-header p {
        margin: 0;
        opacity: 0.9;
        font-size: 1rem;
        position: relative;
        z-index: 1;
    }

    /* Área do Formulário */
    .login-form-area {
        padding: 2rem;
    }

    /* Espaçamento das Seções */
    .srow {
        margin-bottom: 1.5em;
    }

    /* Cards de Usuários Salvos - Tema Atualizado */
    .saved-user {
        background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
        border: 1px solid #dee2e6;
        border-radius: 15px;
        padding: 1.5rem;
        margin-bottom: 1.5rem;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.08);
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
    }

    .saved-user::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        height: 100%;
        width: 4px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }

    .saved-user:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.12);
    }

    /* Indicadores de Usuário */
    .loggedIn::before {
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    }

    .loggedIn {
        background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
    }

    .loggedIn .fa-user {
        color: #1976d2;
    }
    
    .fa-user {
        color: #78909c;
        font-size: 1.2em;
    }
    
    .fa-info-circle {
        color: #667eea;
        margin-left: 3px;
    }

    /* Labels com Estilo Moderno */
    label {
        font-weight: 500;
        color: #495057;
        font-size: 0.9rem;
        margin-bottom: 0.5rem;
        display: block;
    }

    /* Inputs com Ícones */
    .input-group {
        position: relative;
        margin-bottom: 1.5rem;
    }

    .input-icon {
        position: absolute;
        left: 1rem;
        top: 50%;
        transform: translateY(-50%);
        color: #667eea;
        font-size: 1.1rem;
        z-index: 1;
    }

    input[type="text"], 
    input[type="password"] {
        width: 100%;
        padding: 1rem 1rem 1rem 2.8rem;
        border: 2px solid #e9ecef;
        border-radius: 12px;
        font-size: 1rem;
        background: #ffffff;
        transition: all 0.3s ease;
        color: #495057;
        box-sizing: border-box;
        position: relative;
    }

    input[type="text"]:focus, 
    input[type="password"]:focus {
        border-color: #667eea;
        outline: none;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        transform: translateY(-1px);
    }

    input[type="text"]:focus + .input-icon,
    input[type="password"]:focus + .input-icon {
        color: #667eea;
    }

    /* Container de Senha */
    .input-password-wrapper {
        position: relative;
        display: block;
    }
    
    .input-password-wrapper input {
        padding-right: 3rem;
    }
    
    .show-password-btn {
        position: absolute;
        right: 1rem;
        top: 50%;
        transform: translateY(-50%);
        background: transparent;
        border: none;
        cursor: pointer;
        color: #6c757d;
        font-size: 1rem;
        padding: 0.5rem;
        border-radius: 8px;
        transition: all 0.2s ease;
        width: 2.2rem;
        height: 2.2rem;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .show-password-btn:hover {
        color: #667eea;
        background: rgba(102, 126, 234, 0.1);
    }
    
    .show-password-btn:focus {
        outline: 2px solid #667eea;
        outline-offset: 2px;
    }

    /* Botões com Gradiente */
    button {
        border-radius: 12px;
        font-weight: 500;
        font-size: 1rem;
        padding: 1rem 2rem;
        border: none;
        cursor: pointer;
        transition: all 0.3s ease;
        min-height: 48px;
        box-sizing: border-box;
        position: relative;
        overflow: hidden;
    }

    button:not(:disabled) {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
    }

    button:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
    }

    button:active:not(:disabled) {
        transform: translateY(0);
    }

    button:disabled {
        background: #e9ecef;
        color: #6c757d;
        cursor: not-allowed;
        box-shadow: none;
    }

    /* Botões de Perigo */
    button.btn-danger:not(:disabled) {
        background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
        box-shadow: 0 4px 15px rgba(255, 107, 107, 0.3);
    }

    button.btn-danger:hover:not(:disabled) {
        box-shadow: 0 8px 25px rgba(255, 107, 107, 0.4);
    }

    /* Checkbox Personalizado */
    input[type="checkbox"] {
        width: 1.2rem;
        height: 1.2rem;
        accent-color: #667eea;
        margin-right: 0.75rem;
    }

    /* Links com Cor do Tema */
    a {
        color: #667eea;
        text-decoration: none;
        font-weight: 500;
        transition: color 0.2s ease;
    }

    a:hover {
        color: #764ba2;
        text-decoration: underline;
    }

    /* Seções de Info */
    .info-section {
        text-align: center;
        margin-top: 2rem;
        padding-top: 1.5rem;
        border-top: 1px solid #e9ecef;
    }

    /* Responsividade */
    @media (max-width: 768px) {
        .content {
            padding: 1rem 0.5rem;
        }
        
        .eleven.columns.offset-by-one {
            max-width: 95%;
            border-radius: 15px;
        }
        
        .login-header {
            padding: 1.5rem;
        }
        
        .login-header h3 {
            font-size: 1.5rem;
        }
        
        .login-form-area {
            padding: 1.5rem;
        }
        
        h2 {
            font-size: 2rem;
            margin-bottom: 2rem;
        }
        
        input[type="text"], 
        input[type="password"] {
            padding: 0.875rem 0.875rem 0.875rem 2.5rem;
        }
        
        .input-icon {
            left: 0.875rem;
        }
        
        button {
            width: 100%;
            margin-bottom: 0.75rem;
        }
        
        /* Stack columns on mobile */
        .srow .columns {
            width: 100%;
            margin-left: 0;
        }
        
        .two.columns,
        .one.column,
        .four.columns,
        .five.columns {
            width: 100%;
            margin-left: 0;
        }
    }
</style>